import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger } from '../lib/gsap'
import { riderState } from '../lib/rider'
import { trackPointer } from '../lib/puppet'
import { miniCanvasSize } from '../lib/miniPuppet'
import { MINI_RIG } from '../data/miniRig'
import { HERO_RIG } from '../data/heroRig'
import { MiniAvatar, type MiniAvatarHandle } from './MiniAvatar'
import { COMPACT_W, compactFigure, useCompactMode } from './AvatarSlot'

/*
  Mini Kevin on phones and tablets (below 1280 px, motion allowed). The margins
  are only a few pixels wide there, so the small one rides the right edge of the
  screen at the height of the red line's tip. The copy is set flush left, so its
  ragged right side leaves the most room by that edge, and the line itself runs in
  the left gutter most of the way. He is in full view wherever the edge is free
  and steps back out of the screen whenever a line of text, a tag, a button, a
  link or a picture comes up beside him, so he never covers any of them (he looks
  ahead of the scroll, so he is out of the way before anything arrives).
  The big avatar hands over to him as the hero leaves: the big one shrinks a
  little toward his head and fades while the small one pops in at the edge. While
  a pinned scene plays he stands still (he may only step out of the way), and at
  the end he lands small in the contact board's bottom-right corner, under the
  buttons, coming in from the right edge.
  He is fixed to the screen while he rides, like the pinned scenes, and moves with
  the page once he lands, like the board.
*/

// boxes he keeps clear of; text he keeps clear of line by line
const OBSTACLES = 'a,button,input,select,textarea,img,video,picture,canvas,iframe,figure,.tag,[data-card]'
// not obstacles: himself, the faint ghost words of the board, screen reader text and the big avatar he takes over from
const SKIP = '[data-rider], .ghost-marks, .sr-only, #inicio [data-avatar]'
type Reaction = 'hop' | 'wave' | 'happy' | 'wink'
const REACTIONS: [string, Reaction[]][] = [
  ['#proyectos', ['wave']],
  ['#experiencia', ['wink']],
  ['#stack', ['hop']],
  ['#certificaciones', ['happy']],
  ['#contacto', ['wave']],
]
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
type Near = { node: Node; text: boolean; top: number; bottom: number; scroll: number }

export function CompactRider({ scope }: { scope: React.RefObject<HTMLElement | null> }) {
  const compact = useCompactMode()
  const box = useRef<HTMLDivElement>(null)
  const av = useRef<MiniAvatarHandle>(null)

  useEffect(() => {
    if (!compact) return
    const main = scope.current
    const el = box.current
    const big = main?.querySelector<HTMLElement>('[data-avatar]')
    const bigInner = main?.querySelector<HTMLElement>('[data-avatar-inner]')
    const slot = main?.querySelector<HTMLElement>('[data-avatar-slot="corner"]')
    if (!main || !el || !big || !bigInner || !slot) return

    const pointer = trackPointer()
    const size = miniCanvasSize(COMPACT_W)
    const k = COMPACT_W / MINI_RIG.width
    const feetY = (MINI_RIG.feet.y + 140) * k // where his feet are in the canvas, before scaling
    const midX = size.pad + COMPACT_W / 2 // the middle of his figure in the canvas
    bigInner.style.transformOrigin = `${(HERO_RIG.headCenter.x / HERO_RIG.width) * 100}% ${(HERO_RIG.headCenter.y / HERO_RIG.height) * 100}%`
    let fig = compactFigure()
    const onResize = () => { fig = compactFigure() }
    window.addEventListener('resize', onResize)

    // what is on the page, gathered again whenever it changes; what is near the screen, every few frames
    let texts: Text[] = []
    let boxes: Element[] = []
    let near: Near[] = []
    let dirty = true
    const collect = () => {
      const found: Text[] = []
      const tw = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        const p = n.parentElement
        if (p && n.textContent?.trim() && !p.closest(SKIP)) found.push(n as Text)
      }
      texts = found
      boxes = [...main.querySelectorAll(OBSTACLES)].filter((e) => !e.closest(SKIP))
      dirty = false
    }
    const mo = new MutationObserver(() => { dirty = true })
    mo.observe(main, { childList: true, subtree: true, characterData: true })
    const pick = () => {
      const vh = window.innerHeight
      const sc = window.scrollY
      const seen = new Map<Element, DOMRect>()
      const rectOf = (e: Element) => {
        let r = seen.get(e)
        if (!r) { r = e.getBoundingClientRect(); seen.set(e, r) }
        return r
      }
      const out: Near[] = []
      for (const n of texts) {
        const p = n.parentElement
        if (!p || !n.isConnected) continue
        const r = rectOf(p)
        if (r.width > 0 && r.bottom > -600 && r.top < vh + 600) out.push({ node: n, text: true, top: r.top, bottom: r.bottom, scroll: sc })
      }
      for (const e of boxes) {
        if (!e.isConnected) continue
        const r = rectOf(e)
        if (r.width > 0 && r.bottom > -600 && r.top < vh + 600) out.push({ node: e, text: false, top: r.top, bottom: r.bottom, scroll: sc })
      }
      near = out
    }
    // the free room by the right edge over a band of the screen: exactly where he stands (a hard limit)
    // and stretched ahead of the scroll (where he aims, so he steps out before anything arrives)
    const range = document.createRange()
    const room = { now: 0, ahead: 0 }
    const measure = (top: number, bottom: number, ahead: number, vw: number) => {
      let now = vw
      let soon = vw
      const sc = window.scrollY
      const t0 = top - ahead
      const b0 = bottom + ahead
      for (const o of near) {
        const slack = 240 + Math.abs(sc - o.scroll)
        if (o.bottom < t0 - slack || o.top > b0 + slack || !o.node.isConnected) continue
        let rects: ArrayLike<DOMRect>
        if (o.text) { range.selectNodeContents(o.node); rects = range.getClientRects() } else rects = [(o.node as Element).getBoundingClientRect()]
        for (let i = 0; i < rects.length; i++) {
          const q = rects[i]
          // things just past the right edge count ahead too: a pinned scene may slide them in sideways
          if (q.width < 1 || q.height < 1 || q.right <= 0 || q.left >= vw + 160 || q.bottom < t0 || q.top > b0) continue
          const free = Math.max(0, vw - q.right)
          soon = Math.min(soon, free)
          if (q.left < vw && q.bottom >= top && q.top <= bottom) now = Math.min(now, free)
        }
      }
      room.now = now
      room.ahead = soon
    }

    // how far the big avatar has handed over: 0 while his head is below 30% of the screen, 1 at 10%
    const handTarget = () => {
      const r = big.getBoundingClientRect()
      const headY = r.top + (HERO_RIG.headCenter.y / HERO_RIG.height) * r.height
      const vh = window.innerHeight
      return clamp((vh * 0.3 - headY) / (vh * 0.2))
    }

    const ease = gsap.parseEase('power2.inOut')
    const smooth = (v: number) => v * v * (3 - 2 * v)
    let tipY = 0
    let vy = 0
    let tipReady = false
    let x = NaN // his figure's left edge on screen
    let vx = 0
    let shown = false
    let wasParked = false
    let parkX = NaN
    let parkShown = false
    let freeSince = -1
    let hand = handTarget()
    let handV = 0
    let wasSmall = hand > 0.95
    let ride = 0
    let clock = 0
    let waveUntil = 0
    let landed = false
    let fixed = true
    let lastCollect = -1e9
    let lastPick = -1e9
    let pickScroll = -1e9
    el.style.position = 'fixed'

    const react = (r: Reaction) => {
      if (riderState.gap || !shown) return // still while a pinned scene plays, and only when in view
      const m = av.current?.mini()
      if (r === 'hop') m?.hop()
      if (r === 'wave') waveUntil = clock + 1.8
      if (r === 'happy') m?.happy()
      if (r === 'wink') m?.wink()
    }

    const tick = (_t: number, dtMs: number) => {
      const inp = av.current?.input
      if (!inp) return
      const dt = Math.min(0.05, dtMs / 1000)
      clock += dt
      const now = performance.now()
      if ((dirty && now - lastCollect > 300) || now - lastCollect > 3000) { collect(); lastCollect = now }
      // what is near the screen: every few frames, and at once after a long scroll
      if (now - lastPick > 150 || Math.abs(window.scrollY - pickScroll) > 100) { pick(); lastPick = now; pickScroll = window.scrollY }
      if (riderState.stamp === 0) return
      const vw = document.documentElement.clientWidth
      const vh = window.innerHeight
      const sc = fig / COMPACT_W
      const figH = MINI_RIG.feet.y * k * sc
      const fresh = now - riderState.stamp < 140
      const velocity = fresh ? riderState.velocity : 0
      const parked = riderState.gap

      // 1) the big one hands over to the small one as the hero leaves
      const W = 9
      handV += (W * W * (handTarget() - hand) - 2 * W * handV) * dt
      hand = clamp(hand + handV * dt)
      const fade = smooth(clamp(hand / 0.7))
      bigInner.style.opacity = (1 - fade).toFixed(3)
      bigInner.style.transform = `scale(${(1 - 0.14 * ease(hand)).toFixed(4)})`
      bigInner.style.visibility = fade > 0.999 ? 'hidden' : ''
      bigInner.style.pointerEvents = fade > 0.5 ? 'none' : ''
      const popIn = ease(clamp((hand - 0.35) / 0.5))
      if (hand > 0.95 && !wasSmall) { wasSmall = true; av.current?.mini()?.wink() }
      if (hand < 0.2) wasSmall = false

      // 2) the height of the line's tip, followed on a soft spring
      const sy = riderState.sy
      if (!tipReady) { tipY = sy; tipReady = true }
      const K = 70
      vy = clamp(vy + (-K * (tipY - sy) - 2 * Math.sqrt(K) * vy) * dt, -1600, 1600)
      tipY += vy * dt
      if (Math.abs(tipY - sy) > vh * 0.9) { tipY = sy; vy = 0 }
      const feet = tipY + 8

      // 3) how far in from the right edge he may stand, never over anything
      measure(feet - figH - 8, feet + 4, 40 + Math.min(140, Math.abs(velocity) * 0.2), vw)
      // a little more room when his arms swing out: walking, and both arms up in a hop
      const M = 3 + (inp.walk > 0 ? 5 : 0) + (av.current?.mini()?.hopping ? 8 : 0)
      let aim = Math.max(vw - 6 - fig, vw - room.ahead + M)
      const bound = vw - room.now + M
      // a sliver of him would read as a glitch: under a third of his width he steps out (back in from 40%)
      let wantShown = vw - aim >= fig * (shown ? 0.34 : 0.4)
      // while a pinned scene plays he stays where he is: he may step out of the way, never further in.
      // Out of the way, he comes back only once the edge has stayed free for a while, and stands still there.
      if (parked && !wasParked) { parkX = x; parkShown = shown; freeSince = -1 }
      wasParked = parked
      if (parked) {
        if (!parkShown) {
          if (!wantShown) freeSince = -1
          else if (freeSince < 0) freeSince = clock
          else if (clock - freeSince > 0.6) { parkShown = true; parkX = aim }
          if (!parkShown) wantShown = false
        }
        if (!wantShown) parkShown = false
        if (Number.isFinite(parkX)) aim = Math.max(aim, parkX)
      }
      const out = vw + 10
      const target = wantShown ? aim : out
      if (!Number.isFinite(x)) x = out
      const Kx = 90
      vx = clamp(vx + (-Kx * (x - target) - 2 * Math.sqrt(Kx) * vx) * dt, -1800, 1800)
      x += vx * dt
      if (x < bound) { x = bound; vx = Math.max(vx, 0) }
      shown = wantShown

      // 4) and lands small in the board's corner at the end, coming in from the right edge
      const cs = slot.getBoundingClientRect()
      const rest = document.documentElement.scrollHeight - vh - window.scrollY
      const c = ease(Math.max(clamp((vh * 0.95 - cs.top) / (vh * 0.45)), clamp(1 - (rest - 30) / (vh * 0.5))))
      ride += ((riderState.visible ? 1 : 0) - ride) * 0.12
      let x0: number
      let y0: number
      let s: number
      let op: number
      if (c < 0.5) {
        s = sc * mix(0.6, 1, popIn)
        x0 = x + fig / 2 - midX * s
        y0 = feet - feetY * s
        op = popIn * ride * (1 - smooth(clamp(c / 0.5)))
      } else {
        s = cs.width / size.w
        x0 = mix(vw + 6 - size.pad * s, cs.left, ease(clamp((c - 0.5) / 0.5)))
        y0 = cs.top
        op = 1
      }
      // fixed to the screen while riding, with the page once landing (the switch happens while he is unseen)
      const wantFixed = c < 0.5
      if (wantFixed !== fixed) { fixed = wantFixed; el.style.position = fixed ? 'fixed' : 'absolute' }
      const mr = fixed ? { left: 0, top: 0 } : main.getBoundingClientRect()
      el.style.transform = `translate3d(${(x0 - mr.left).toFixed(1)}px, ${(y0 - mr.top).toFixed(1)}px, 0) scale(${s.toFixed(4)})`
      el.style.opacity = op.toFixed(3)
      if (c > 0.85 && !landed) { landed = true; waveUntil = clock + 1.8; av.current?.mini()?.happy() }
      if (c < 0.5) landed = false
      if (import.meta.env.DEV) Object.assign(window, { __compact: { x, aim, bound, shown, parked, room: { ...room }, hand, popIn, c, op, near: near.length, texts: texts.length } })

      // 5) steps while the page moves, looks into the page (or at the finger), waves out of the screen
      const riding = c < 0.5 && popIn > 0.5 && shown
      const moving = !parked && riding && Math.abs(velocity) > 60
      inp.walk = moving ? clamp(Math.abs(velocity) / 1400, 0.4, 1) : 0
      inp.lean = moving ? clamp(velocity / 2600, -1, 1) * 0.3 : 0
      if (moving) {
        inp.lookX = -0.35
        inp.lookY = Math.sign(velocity) * 0.4
      } else if (now - pointer.t < 4000) {
        const r = el.getBoundingClientRect()
        inp.lookX = Math.tanh((pointer.x - (r.left + r.width / 2)) / (window.innerWidth * 0.3))
        inp.lookY = Math.tanh((pointer.y - (r.top + r.height * 0.35)) / (window.innerHeight * 0.4))
      } else if (!parked) {
        inp.lookX = -0.45 + Math.sin(clock * 0.45) * 0.2
        inp.lookY = Math.sin(clock * 0.31) * 0.15
      }
      // the waving arm is on the figure's right, so it swings out of the screen (or toward the board's frame)
      inp.wave = clock < waveUntil ? 1 : 0
    }
    gsap.ticker.add(tick)

    const triggers = REACTIONS.map(([sel, rs]) => ScrollTrigger.create({ trigger: sel, start: 'top 62%', onEnter: () => rs.forEach(react) }))
    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener('resize', onResize)
      mo.disconnect()
      triggers.forEach((t) => t.kill())
      bigInner.style.transform = ''
      bigInner.style.opacity = ''
      bigInner.style.visibility = ''
      bigInner.style.pointerEvents = ''
      // the transform origin stays: the desktop rider uses the same one and may have set it already
    }
  }, [compact, scope])

  if (!compact) return null
  return (
    <div ref={box} data-rider aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-[4] origin-top-left opacity-0 will-change-transform">
      <MiniAvatar ref={av} width={COMPACT_W} driven />
    </div>
  )
}
