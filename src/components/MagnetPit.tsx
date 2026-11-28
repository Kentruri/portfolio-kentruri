import { useEffect, useRef, useState } from 'react'
import { MAGNETS, type Magnet } from '../data/stack'
import { usePrefs } from '../lib/prefs'

/*
  Tech magnets on a board ledge. Matter.js runs only while the pit is on screen.
  Fine pointers drag and throw; touch taps nudge, so the page still scrolls.
*/

const MARKER_COLORS = ['--blue', '--red', '--green', '--ink']

export function MagnetPit() {
  const { t, theme } = usePrefs()
  const wrap = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const dropRef = useRef<() => void>(() => {})
  const [reduce] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    if (reduce) return
    const el = wrap.current
    const cv = canvas.current
    if (!el || !cv) return
    let stop = () => {}
    let started = false
    let visible = false

    const io = new IntersectionObserver(async ([e]) => {
      visible = e.isIntersecting
      if (!visible || started) return
      started = true
      stop = await run(el, cv, () => visible, dropRef)
    }, { threshold: 0.25 })
    io.observe(el)
    return () => { io.disconnect(); stop() }
  }, [reduce, theme])

  if (reduce) {
    return (
      <ul className="flex flex-wrap gap-2.5" aria-label="Stack">
        {MAGNETS.map((m) => <li key={m.id} className="tag !text-[var(--ink)] !bg-[color-mix(in_srgb,var(--ink)_8%,transparent)]">{m.label}</li>)}
      </ul>
    )
  }

  return (
    <div>
      <div ref={wrap} className="relative h-[440px] w-full overflow-hidden rounded-[18px] bg-[color-mix(in_srgb,var(--board-2)_70%,transparent)] shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--ink)_10%,transparent)] sm:h-[500px]">
        <canvas ref={canvas} className="absolute inset-0 h-full w-full touch-pan-y" aria-label={t.stack.lead} role="img" />
      </div>
      <div className="mt-3 flex items-center justify-between gap-4">
        <span className="hand text-lg text-[var(--ink-3)]">{t.stack.hint}</span>
        <button type="button" onClick={() => dropRef.current()} className="btn btn-ghost !min-h-10 !px-3.5 !py-2 !text-sm">
          {t.stack.reset}
        </button>
      </div>
    </div>
  )
}

async function run(el: HTMLDivElement, cv: HTMLCanvasElement, isVisible: () => boolean, dropRef: { current: () => void }) {
  const Matter = (await import('matter-js')).default
  const { Engine, Bodies, Composite, Body, Mouse, MouseConstraint, Events, Query } = Matter
  const css = getComputedStyle(document.documentElement)
  const colors = MARKER_COLORS.map((v) => css.getPropertyValue(v).trim() || '#1c1c1c')
  const board = css.getPropertyValue('--board').trim() || '#f3f4f1'
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  let W = el.clientWidth
  let H = el.clientHeight
  const ctx = cv.getContext('2d')!
  const size = () => {
    W = el.clientWidth; H = el.clientHeight
    cv.width = W * dpr; cv.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }
  size()

  const engine = Engine.create({ gravity: { x: 0, y: 1.1 } })
  const walls: Matter.Body[] = []
  const buildWalls = () => {
    walls.forEach((w) => Composite.remove(engine.world, w))
    walls.length = 0
    const o = { isStatic: true }
    walls.push(Bodies.rectangle(W / 2, H + 40, W * 3, 80, o), Bodies.rectangle(-40, H / 2, 80, H * 4, o), Bodies.rectangle(W + 40, H / 2, 80, H * 4, o))
    Composite.add(engine.world, walls)
  }
  buildWalls()

  const small = W < 640
  const icons = new Map<string, Path2D>()
  const bodies: { body: Matter.Body; m: Magnet; r: number; color: string }[] = []
  const drop = () => {
    bodies.forEach((b) => Composite.remove(engine.world, b.body))
    bodies.length = 0
    MAGNETS.forEach((m, i) => {
      const r = m.path ? (small ? 26 : 32) : (small ? 27 : 33) + Math.min(m.label.length, 8) * (small ? 1.2 : 1.6)
      const x = 50 + ((i * 97) % Math.max(60, W - 100))
      const body = Bodies.circle(x, -60 - i * 46, r, { restitution: 0.42, friction: 0.08, frictionAir: 0.014, density: 0.0016 })
      Body.setAngle(body, (i % 5) * 0.3)
      bodies.push({ body, m, r, color: colors[i % colors.length] })
      if (m.path && !icons.has(m.id)) icons.set(m.id, new Path2D(m.path))
    })
    Composite.add(engine.world, bodies.map((b) => b.body))
  }
  drop()
  dropRef.current = drop

  const fine = window.matchMedia('(pointer: fine)').matches
  let mc: Matter.MouseConstraint | null = null
  if (fine) {
    const mouse = Mouse.create(cv)
    mouse.pixelRatio = 1
    // keep page scrolling with the wheel over the pit
    const m = mouse as unknown as { mousewheel: EventListener }
    cv.removeEventListener('wheel', m.mousewheel)
    cv.removeEventListener('mousewheel', m.mousewheel)
    cv.removeEventListener('DOMMouseScroll', m.mousewheel)
    mc = MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.18, damping: 0.08 } })
    Composite.add(engine.world, mc)
    Events.on(mc, 'startdrag', () => { cv.style.cursor = 'grabbing' })
    Events.on(mc, 'enddrag', () => { cv.style.cursor = 'grab' })
    cv.style.cursor = 'grab'
  }
  const onTap = (e: PointerEvent) => {
    if (fine) return
    const r = cv.getBoundingClientRect()
    const p = { x: e.clientX - r.left, y: e.clientY - r.top }
    const hit = Query.point(bodies.map((b) => b.body), p)[0]
    if (hit) Body.applyForce(hit, hit.position, { x: (Math.random() - 0.5) * 0.06, y: -0.09 * hit.mass })
  }
  cv.addEventListener('pointerdown', onTap)

  const ro = new ResizeObserver(() => { size(); buildWalls() })
  ro.observe(el)

  let raf = 0
  let last = performance.now()
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    if (!isVisible()) { last = now; return }
    const dt = Math.min(32, now - last)
    last = now
    Engine.update(engine, dt)
    ctx.clearRect(0, 0, W, H)
    for (const { body, m, r, color } of bodies) {
      const { x, y } = body.position
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(body.angle)
      ctx.beginPath()
      ctx.arc(2, 5, r, 0, Math.PI * 2)
      ctx.fillStyle = 'rgba(0,0,0,0.16)'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()
      const ink = color === colors[3] ? board : '#ffffff'
      if (m.path) {
        const s = (r * 1.05) / 24
        ctx.scale(s, s)
        ctx.translate(-12, -12)
        ctx.fillStyle = ink
        ctx.fill(icons.get(m.id)!)
      } else {
        ctx.fillStyle = ink
        let fs = Math.round(r * 0.5)
        ctx.font = `700 ${fs}px "Archivo Variable", sans-serif`
        const tw = ctx.measureText(m.label).width
        if (tw > r * 1.55) { fs = Math.floor(fs * (r * 1.55) / tw); ctx.font = `700 ${fs}px "Archivo Variable", sans-serif` }
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(m.label, 0, 1)
      }
      ctx.restore()
    }
  }
  raf = requestAnimationFrame(frame)

  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    cv.removeEventListener('pointerdown', onTap)
    if (mc) Composite.remove(engine.world, mc)
    Engine.clear(engine)
  }
}
