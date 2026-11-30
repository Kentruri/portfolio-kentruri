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
  are only a few pixels wide there, so the small one stands, whole, on a free spot
  by the right edge of the screen: the free spot nearest the height of the red
  line's tip, with no line of text, tag, button, link, picture or card beside
  him. The copy is set flush left, so its ragged right side is where such spots
  are. His spot is held in page coordinates, so he scrolls with the page like
  everything on it and never wobbles against it; when the spot leaves the screen
  (or something fades into it) he fades out and pops up on the next free spot, so
  he never slides over anything and never shows as a sliver.
  The big avatar hands over to him as the hero leaves: the big one shrinks a
  little toward his head and fades while the small one pops in. While a pinned
  scene plays he waits out of view, and at the end he lands once, small, in the
  contact board's bottom-right corner under the buttons, and stays there until
  the corner is almost out of view again.
*/

// boxes he keeps clear of (links, buttons, media, tags, sticky notes, papers, cards); text line by line
const OBSTACLES = 'a,button,input,select,textarea,img,video,picture,canvas,iframe,figure,.tag,.note,.paper,[data-card]'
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
type Near = { node: Node; text: boolean }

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
        if (r.width > 0 && r.bottom > -600 && r.top < vh + 600) out.push({ node: n, text: true })
      }
      for (const e of boxes) {
        if (!e.isConnected) continue
        const r = rectOf(e)
        if (r.width > 0 && r.bottom > -600 && r.top < vh + 600) out.push({ node: e, text: false })
      }
      near = out
    }
    // what stands by the right edge of the screen now: the boxes of every line of text and every
    // link, button, picture, tag or card that reaches into the strip he would stand in
    const range = document.createRange()
    let strip: { top: number; bottom: number }[] = []
    const measureStrip = (left: number, vh: number) => {
      const out: { top: number; bottom: number }[] = []
      const add = (q: DOMRect) => {
        if (q.width < 1 || q.height < 1 || q.right <= left || q.bottom < -40 || q.top > vh + 40) return
        out.push({ top: q.top, bottom: q.bottom })
      }
      for (const o of near) {
        if (!o.node.isConnected) continue
        if (o.text) {
          range.selectNodeContents(o.node)
          const rs = range.getClientRects()
          for (let i = 0; i < rs.length; i++) add(rs[i])
        } else add((o.node as Element).getBoundingClientRect())
      }
      strip = out
    }
    const clear = (top: number, bottom: number) => strip.every((q) => q.bottom < top || q.top > bottom)

    // how far the big avatar has handed over: 0 while his head is below 30% of the screen, 1 at 10%
    const handTarget = () => {
      const r = big.getBoundingClientRect()
      const headY = r.top + (HERO_RIG.headCenter.y / HERO_RIG.height) * r.height
      const vh = window.innerHeight
      return clamp((vh * 0.3 - headY) / (vh * 0.2))
    }

    const ease = gsap.parseEase('power2.inOut')
    const smooth = (v: number) => v * v * (3 - 2 * v)
    // Where he stands: a free spot by the right edge, held in page coordinates, so he scrolls with
    // the page like everything on it (no wobble against the text). When his spot leaves the screen
    // he fades out and pops up on the next free spot near the line's tip; at the end he lands in the
    // board's corner. He changes spots by fading, never by sliding over anything.
    type Spot = { kind: 'ledge'; y: number } | { kind: 'slot' } | null
    let shown: Spot = null // the spot he is drawn at
    let want: Spot = null // the spot he is heading for
    let op = 0
    let landing = false
    let hand = handTarget()
    let handV = 0
    let wasSmall = hand > 0.95
    let clock = 0
    let waveUntil = 0
    let landed = false
    let lastCollect = -1e9
    let lastPick = -1e9
    let pickScroll = -1e9
    let lastScroll = window.scrollY
    let scrollV = 0
    const same = (a: Spot, b: Spot) => (a === null || b === null ? a === b : a.kind === b.kind && (a.kind === 'slot' || (b.kind === 'ledge' && a.y === b.y)))

    const react = (r: Reaction) => {
      if (riderState.gap || !shown || op < 0.9) return // still while a pinned scene plays, and only when in view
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
      const scroll = window.scrollY
      scrollV = scrollV * 0.8 + ((scroll - lastScroll) / dt) * 0.2
      lastScroll = scroll
      const sc = fig / COMPACT_W
      const figH = MINI_RIG.feet.y * k * sc
      const left = vw - 6 - fig // his figure's left edge on a ledge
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

      // 2) where he should be
      measureStrip(left - 10, vh) // 10px clear of anything, on his left
      const band = (feet: number) => clear(feet - figH - 12, feet + 6)
      const cs = slot.getBoundingClientRect()
      const rest = document.documentElement.scrollHeight - vh - scroll
      // lands once the corner is well in view, leaves it only when it is almost gone again
      if (!landing && (cs.top < vh * 0.82 || rest < 40)) landing = true
      if (landing && cs.top > vh * 0.97 && rest > 80) landing = false
      const top = Math.max(84, vh * 0.26) + figH // feet no higher than this: clear of the nav
      const bottom = vh * 0.94
      let forced = false
      if (landing) want = { kind: 'slot' }
      else if (parked || popIn < 0.05) want = null // a pinned scene plays: he waits out of the way
      else {
        const cur = want && want.kind === 'ledge' ? want.y - scroll : NaN
        const ok = Number.isFinite(cur) && cur > top && cur < bottom && band(cur)
        if (want && want.kind === 'ledge' && Number.isFinite(cur) && !band(cur)) forced = true
        if (!ok) {
          // the free spot nearest the tip line (62% of the screen), looking both ways
          const aim = vh * 0.62 + 8
          let found = NaN
          for (let d = 0; d < vh && !Number.isFinite(found); d += 8) {
            for (const f of d ? [aim + d, aim - d] : [aim]) {
              if (f > top && f < bottom && band(f)) { found = f; break }
            }
          }
          want = Number.isFinite(found) ? { kind: 'ledge', y: Math.round(found + scroll) } : null
        }
      }
      // is the spot he is drawn at still good: on screen, clear of the nav, nothing beside him
      const shownY = shown && shown.kind === 'ledge' ? shown.y - scroll : NaN
      const shownOk = !shown || shown.kind === 'slot' || (shownY > top && shownY < bottom && band(shownY))
      // something came into his spot (a block fading in): out at once, he never covers it
      if (forced || (shown && shown.kind === 'ledge' && !band(shownY))) op = 0
      // 3) fade out of the old spot (quickly), then pop up on the new one; never fade in on a spot that is not good
      if (!same(shown, want)) {
        op = Math.max(0, op - dt * 8)
        if (op <= 0) shown = want
      } else if (shown && shownOk) op = Math.min(1, op + dt * 5)
      else op = Math.max(0, op - dt * 8)

      // 4) draw him there
      const mr = main.getBoundingClientRect()
      let x0 = 0
      let y0 = 0
      let s = sc
      if (shown && shown.kind === 'slot') {
        s = cs.width / size.w
        x0 = cs.left - mr.left
        y0 = cs.top - mr.top
      } else if (shown) {
        s = sc * mix(0.72, 1, ease(op)) * mix(0.6, 1, popIn)
        x0 = left + fig / 2 - midX * s - mr.left
        y0 = shown.y - scroll - feetY * s - mr.top
      }
      el.style.transform = `translate3d(${x0.toFixed(1)}px, ${y0.toFixed(1)}px, 0) scale(${s.toFixed(4)})`
      const vis = shown ? op * (shown.kind === 'slot' ? 1 : popIn) : 0
      el.style.opacity = vis.toFixed(3)
      // landed: a wave and a wink, no hop, so he settles once and stays put
      if (shown && shown.kind === 'slot' && op > 0.9 && !landed) { landed = true; waveUntil = clock + 1.8; av.current?.mini()?.wink() }
      if (!landing) landed = false
      if (import.meta.env.DEV) Object.assign(window, { __compact: { shown, want, op, landing, parked, hand, popIn, strip: strip.length } })

      // 5) steps while the page moves, looks into the page (or at the finger), waves out of the screen
      const moving = !parked && vis > 0.5 && !landing && Math.abs(scrollV) > 80
      inp.walk = moving ? clamp(Math.abs(scrollV) / 1600, 0.35, 0.8) : 0
      inp.lean = 0
      if (moving) {
        inp.lookX = -0.35
        inp.lookY = Math.sign(scrollV) * 0.35
      } else if (now - pointer.t < 4000) {
        const r = el.getBoundingClientRect()
        inp.lookX = Math.tanh((pointer.x - (r.left + r.width / 2)) / (window.innerWidth * 0.3))
        inp.lookY = Math.tanh((pointer.y - (r.top + r.height * 0.35)) / (window.innerHeight * 0.4))
      } else {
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
    <div ref={box} data-rider aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-[4] origin-top-left opacity-0 will-change-transform">
      <MiniAvatar ref={av} width={COMPACT_W} driven />
    </div>
  )
}
