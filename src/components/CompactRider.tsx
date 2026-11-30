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
  are only a few pixels wide there, so the small one stands, whole, beside the
  section titles: to the right of one of a title's first lines, standing on it,
  held to the title so he scrolls with it as if stuck to the board next to it.
  Never over any text, tag, button, link, picture, note or card, nor on his way in.
  His walk is tied to the scroll, so it plays backwards when the visitor scrolls
  up: as a title's spot comes up from the bottom of the screen he walks in from
  beyond the right edge to it; when the next title comes up while the last spot
  is still on screen he first walks out of the old spot, then in at the new one.
  He never fades while in view. The big avatar hands over to him as the hero
  leaves (the one fade), and at the end he walks into the contact board's
  bottom-right corner under the buttons, landing once.
*/

// boxes he keeps clear of (links, buttons, media, tags, sticky notes, papers, cards); text line by line
const OBSTACLES = 'a,button,input,select,textarea,img,video,picture,canvas,iframe,figure,.tag,.note,.paper,[data-card]'
// not obstacles: himself, the faint ghost words of the board, screen reader text and the big avatar he takes over from
const SKIP = '[data-rider], .ghost-marks, .sr-only, #inicio [data-avatar]'
// the titles he stands beside, in page order
const TITLES = [
  '#proyectos h2',
  '#proyectos [data-details] h3', // the active project's name, following the carousel
  '[data-statement]', // "Llevo cinco años construyendo..."
  '#experiencia h2',
  '#stack h2',
  '#certificaciones h2',
  '#arquitectura h2',
  '#contacto [data-title]',
]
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
    // is anything in this box of the screen: a line of text, or a link, button, picture, tag, note, paper
    // or card (boxes that hold the title itself do not count)
    const range = document.createRange()
    const blocked = (l: number, t: number, r: number, b: number, own: Element) => {
      const hit = (q: DOMRect) => q.width >= 1 && q.height >= 1 && q.right > l && q.left < r && q.bottom > t && q.top < b
      for (const o of near) {
        if (!o.node.isConnected) continue
        if (o.text) {
          // a letter of a split title may be mid slide: where it ends up is its fixed mask
          const ch = o.node.parentElement?.closest('.ch')
          if (ch) {
            if (hit((ch.parentElement ?? ch).getBoundingClientRect())) return true
            continue
          }
          range.selectNodeContents(o.node)
          const rs = range.getClientRects()
          for (let i = 0; i < rs.length; i++) if (hit(rs[i])) return true
        } else if (!(o.node as Element).contains(own) && hit((o.node as Element).getBoundingClientRect())) return true
      }
      return false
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
    // Where he stands: beside a title, to the right of one of its first lines, standing on it, held to
    // the title (so he scrolls with it, as if stuck to the board next to it, and stays with it in a
    // pinned scene). He changes title only once his spot is off the screen: an unseen jump to the next
    // title, or a short walk when that title is already in view. At the end he walks to the board's corner.
    // 'out': just past the right edge on his row, where he waits when a title has no room left for him
    type Spot = { sel: string; el: Element; w: number; dx: number; dy: number } | { sel: 'slot' } | { sel: 'out'; y: number }
    let spot: Spot | null = null
    // where he is drawn, in page coordinates (figure's left edge, feet), and a walk from one spot to the next
    let px = NaN
    let py = NaN
    // a walk: out to the right edge on his row, unseen down or up to the new row, in to the new spot
    // (a walk along the same row goes straight); from off screen he only walks in
    let glide: { x: number; y: number; t: number; via: boolean; inOnly: boolean } | null = null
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
    let walkV = 0
    type CacheEntry = { el: Element; w: number; sp: Extract<Spot, { el: Element }> | null; near: boolean; at: number; xs: number }
    const cache = new Map<string, CacheEntry>()
    let lastScroll = window.scrollY
    let scrollV = 0
    // a spot beside this title: right of its first, second or third line, with nothing else in his way
    const place = (sel: string, fig: number, figH: number, vw: number): Spot | null => {
      const el = main.querySelector(sel)
      if (!el || !el.getClientRects().length) return null
      const box = el.getBoundingClientRect()
      // a title split into letters that slide in (SplitText): measure each letter's fixed mask, not the moving letter
      const chars = el.querySelectorAll('.ch')
      range.selectNodeContents(el)
      const rects = chars.length ? [...chars].map((c) => (c.parentElement ?? c).getBoundingClientRect()) : [...range.getClientRects()]
      const lines: { bottom: number; right: number }[] = []
      for (const q of rects) {
        if (q.width < 1) continue
        const line = lines.find((ln) => Math.abs(ln.bottom - q.bottom) < 6)
        if (line) line.right = Math.max(line.right, q.right)
        else lines.push({ bottom: q.bottom, right: q.right })
      }
      lines.sort((a, b) => a.bottom - b.bottom)
      for (const ln of lines.slice(0, 3)) {
        const x = Math.min(ln.right + 16, vw - 6 - fig)
        if (x < ln.right + 10) continue
        // his spot and the way in from the right edge, on that row
        if (!blocked(x - 6, ln.bottom - figH - 10, vw, ln.bottom + 4, el)) return { sel, el, w: box.width, dx: x - box.left, dy: ln.bottom - box.top }
      }
      return null
    }
    const react = (r: Reaction) => {
      if (riderState.gap || !spot || hand < 0.9) return // still while a pinned scene plays, and only when in view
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

      // 2) the titles near the screen and his spot beside each (kept, measured again only when a title changes,
      // when it first comes near the screen, or when something takes the spot)
      const out = vw + 12
      for (const sel of TITLES) {
        const el = main.querySelector(sel)
        const c = cache.get(sel)
        const r = el?.getBoundingClientRect()
        const nearNow = !!r && r.bottom > -400 && r.top < vh + 400
        if (!el || !r || !r.width) { cache.delete(sel); continue }
        if (!c || c.el !== el || Math.abs(r.width - c.w) > 1 || (nearNow && !c.near) || (!c.sp && nearNow && clock - c.at > 0.3)) {
          const sp = place(sel, fig, figH, vw) as Extract<Spot, { el: Element }> | null
          cache.set(sel, { el, w: r.width, sp, near: nearNow, at: clock, xs: c && c.el === el && sp ? c.xs : sp ? r.left + sp.dx : NaN })
        } else if (c.sp && nearNow) {
          const sx = r.left + c.sp.dx
          const fy = r.top + c.sp.dy
          // something came up in his spot (a block sliding in): a fresh spot beside the title, or none
          if (blocked(sx - 2, fy - figH - 6, sx + fig + 2, fy + 2, el)) cache.set(sel, { ...c, sp: place(sel, fig, figH, vw) as Extract<Spot, { el: Element }> | null, at: clock })
        }
      }
      // where the scroll puts him: as a title's spot comes up from the bottom of the screen (from his height below
      // the bottom edge until 65% of the screen) he walks in from the right edge to it; scrolling up plays it back.
      // When the next title comes up while the last spot is still on screen, the same stretch is split: out of
      // the old spot to the right first, then in at the new one. All on the scroll, so nothing pops.
      const driven = () => {
        const list = TITLES.map((sel) => cache.get(sel)).filter((c): c is CacheEntry => !!c && !!c.sp)
          .map((c) => {
            const r = c.el.getBoundingClientRect()
            const target = r.left + c.sp!.dx
            c.xs = Number.isFinite(c.xs) ? c.xs + (target - c.xs) * Math.min(1, dt * 7) : target // a new project name: he walks along
            return { x: c.xs, y: r.top + c.sp!.dy }
          })
          .sort((a, b) => a.y - b.y)
        const enter = (y: number) => clamp((vh + figH - y) / (vh * 0.35 + figH))
        let k = -1
        for (let i = 0; i < list.length; i++) if (enter(list[i].y) > 0) k = i
        if (k < 0) return list.length ? { x: out, y: list[0].y + scroll, phase: 'waiting' } : null
        const n = list[k]
        const p = k > 0 ? list[k - 1] : null
        const e = enter(n.y)
        const split = !!p && n.y - p.y < vh + figH
        if (split && e < 0.5) return { x: mix(p!.x, out, ease(e / 0.5)), y: p!.y + scroll, phase: 'leaving' }
        if (split) return { x: mix(out, n.x, ease((e - 0.5) / 0.5)), y: n.y + scroll, phase: e < 1 ? 'entering' : 'beside' }
        return { x: mix(out, n.x, ease(e)), y: n.y + scroll, phase: e < 1 ? 'entering' : 'beside' }
      }

      // 3) the board's corner at the end: a short walk there and back (out by the right edge, in along the new row)
      const cs = slot.getBoundingClientRect()
      const ss = cs.width / size.w
      const rest = document.documentElement.scrollHeight - vh - scroll
      const wasLanding = landing
      if (!landing && (cs.top < vh * 0.82 || rest < 40)) landing = true
      if (landing && cs.top > vh * 0.97 && rest > 80) landing = false
      const target = landing ? { x: cs.left + size.pad * ss, y: cs.top + feetY * ss + scroll, phase: 'corner' } : driven()
      if (landing !== wasLanding && Number.isFinite(px) && target) {
        const seen = py - scroll > 0 && py - scroll - figH < vh && px < vw
        glide = seen ? { x: px, y: py, t: 0, via: Math.abs(target.y - py) > 24, inOnly: false } : null
      }
      spot = landing ? { sel: 'slot' } : target ? spot && 'el' in spot ? spot : ({ sel: 'out', y: target.y } as Spot) : null

      // 4) draw him there
      const mr = main.getBoundingClientRect()
      let s = sc
      if (target) {
        let x = target.x
        let y = target.y
        if (glide) {
          glide.t = Math.min(1, glide.t + dt / (glide.via ? 1.1 : 0.45))
          if (glide.via) {
            if (glide.t < 0.5) {
              x = mix(glide.x, out, ease(glide.t / 0.5))
              y = glide.y
            } else x = mix(out, x, ease((glide.t - 0.5) / 0.5))
          } else {
            x = mix(glide.x, x, ease(glide.t))
            y = mix(glide.y, y, ease(glide.t))
          }
          if (glide.t >= 1) glide = null
        }
        walkV = Number.isFinite(px) ? Math.abs(x - px) / dt : 0
        px = x
        py = y
        s = (landing && !glide ? ss : sc) * mix(0.6, 1, popIn)
      }
      if (Number.isFinite(px)) {
        const x0 = px + fig / 2 - midX * s - mr.left
        const y0 = py - scroll - feetY * s - mr.top
        el.style.transform = `translate3d(${x0.toFixed(1)}px, ${y0.toFixed(1)}px, 0) scale(${s.toFixed(4)})`
      }
      // seen only from the hand-over on: no other fade, ever
      const vis = target && Number.isFinite(px) ? popIn : 0
      el.style.opacity = vis.toFixed(3)
      // landed: a wave and a wink, no hop, so he settles once and stays put
      if (landing && !glide && !landed) { landed = true; waveUntil = clock + 1.8; av.current?.mini()?.wink() }
      if (!landing) landed = false
      if (import.meta.env.DEV) Object.assign(window, { __compact: { spot: spot && spot.sel, glide: !!glide, landing, parked, hand, popIn, px, py, walkV, phase: target ? (glide ? 'walk' : target.phase) : '' } })

      // 5) steps while the page moves, looks into the page (or at the finger), waves out of the screen
      // he walks while he moves across the board (in, out, along); stuck beside his title he stands
      const moving = vis > 0.5 && walkV > 15
      inp.walk = moving ? clamp(walkV / 500, 0.45, 1) : 0
      inp.lean = 0
      if (moving) {
        inp.lookX = 0
        inp.lookY = 0.3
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
