import { useEffect, useRef } from 'react'
import { gsap, ScrollTrigger } from '../lib/gsap'
import { riderState } from '../lib/rider'
import { trackPointer } from '../lib/puppet'
import { miniCanvasSize } from '../lib/miniPuppet'
import { MINI_RIG } from '../data/miniRig'
import { HERO_RIG } from '../data/heroRig'
import { MiniAvatar, type MiniAvatarHandle } from './MiniAvatar'
import { useTravelMode } from './AvatarSlot'

/*
  The big avatar becomes the small one. As the visitor scrolls out of the hero,
  the big Kevin stays where he is on screen while the page moves on, shrinks
  toward his own head until it is the size of the small one's and, with both
  heads lined up, his body melts into the chibi body: the same character, now
  small. The change takes most of a screen of scrolling and follows the scroll
  on a soft spring, so even a quick flick plays it as one smooth move. Mini Kevin
  then walks down to the tip of the red marker line and follows the visitor
  through every section (stepping while the page moves, looking at the cursor
  when it stops, reacting to each section) until he lands on the contact board's
  bottom edge, in full view at the end of the page. While a pinned scene holds
  the red dot he waits on screen beside it. He follows the tip on screen, so a
  fast scroll or "back to top" never leaves him behind. Scrolling back up plays
  it all in reverse. From 1280 px only.
*/

const MW = 104
type Reaction = 'hop' | 'wave' | 'happy' | 'wink' | 'think'
const REACTIONS: [string, Reaction[]][] = [
  ['#proyectos', ['wave']],
  ['#experiencia', ['wink']],
  ['#stack', ['hop']],
  ['#certificaciones', ['happy']],
  ['#arquitectura', ['think']],
  ['#contacto', ['wave']],
]
// head width in each layer's pixels, ear to ear, to line the two heads up
const BIG_HEAD = 375
const MINI_HEAD = 385
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function Protagonist({ scope }: { scope: React.RefObject<HTMLElement | null> }) {
  const travel = useTravelMode()
  const box = useRef<HTMLDivElement>(null)
  const av = useRef<MiniAvatarHandle>(null)

  useEffect(() => {
    if (!travel) return
    const main = scope.current
    const el = box.current
    const big = main?.querySelector<HTMLElement>('[data-avatar]')
    const bigInner = main?.querySelector<HTMLElement>('[data-avatar-inner]')
    const hero = main?.querySelector<HTMLElement>('#inicio')
    const slot = main?.querySelector<HTMLElement>('[data-avatar-slot="contact"]')
    if (!main || !el || !big || !bigInner || !hero || !slot) return

    const pointer = trackPointer()
    const size = miniCanvasSize(MW)
    const k = MW / MINI_RIG.width
    const feetY = (MINI_RIG.feet.y + 140) * k
    const miniHead = { x: size.pad + MINI_RIG.headCenter.x * k, y: (MINI_RIG.headCenter.y + 140) * k }
    bigInner.style.transformOrigin = `${(HERO_RIG.headCenter.x / HERO_RIG.width) * 100}% ${(HERO_RIG.headCenter.y / HERO_RIG.height) * 100}%`
    // the tip, followed on screen (viewport coordinates), so scrolling never leaves him behind
    let tipX = 0
    let tipY = 0
    let tipReady = false
    let vx = 0
    let vy = 0
    let side = -1
    let ride = 1
    let clock = 0
    let waveUntil = 0
    let thinkUntil = 0
    let landed = false
    let hoverAt = -10
    let wasOver = false
    let wasSmall = false
    const ease = gsap.parseEase('power2.inOut')
    const smooth = (v: number) => v * v * (3 - 2 * v)
    // how far the change has gone (0 big, 1 small and at the line), eased toward the scroll on a spring
    const target = () => clamp((window.scrollY - 4) / (hero.offsetHeight * 0.95))
    let prog = target()
    let progV = 0

    const react = (r: Reaction) => {
      if (riderState.gap) return  // still while a pinned scene plays
      const m = av.current?.mini()
      if (r === 'hop') m?.hop()
      if (r === 'wave') waveUntil = clock + 1.8
      if (r === 'happy') m?.happy()
      if (r === 'wink') m?.wink()
      if (r === 'think') thinkUntil = clock + 1.8
    }

    const tick = (_t: number, dtMs: number) => {
      const inp = av.current?.input
      if (!inp) return
      const dt = Math.min(0.05, dtMs / 1000)
      clock += dt
      const mr = main.getBoundingClientRect()
      const vh = window.innerHeight
      const fresh = performance.now() - riderState.stamp < 140
      const velocity = fresh ? riderState.velocity : 0

      // the tip, followed on a critically damped spring with a speed limit, in screen space:
      // the page's own scroll moves him with it at once (a fast scroll or "back to top" never
      // leaves him far behind); only the tip's movement on screen is eased, such as the line
      // changing sides. In a pinned scene the tip waits on the tip line, so he waits there too.
      const sx = riderState.x
      const sy = riderState.sy
      // a pinned scene holds the dot: he stands completely still where he is, no steps, no sway
      const parked = riderState.gap
      if (!tipReady) {
        if (riderState.stamp === 0) return
        tipX = sx
        tipY = sy
        tipReady = true
      }
      const K = 70
      const D = 2 * Math.sqrt(K)
      vx = clamp(vx + (-K * (tipX - sx) - D * vx) * dt, -1400, 1400)
      vy = clamp(vy + (-K * (tipY - sy) - D * vy) * dt, -1600, 1600)
      tipX += vx * dt
      tipY += vy * dt
      // far off screen (a jump through the page), he simply arrives with it
      if (Math.abs(tipY - sy) > vh * 0.9) {
        tipY = sy
        vy = 0
      }
      const w = main.clientWidth
      const want = riderState.x > w * 0.6 ? 1 : riderState.x < w * 0.4 ? -1 : Math.sign(side) || -1
      side += (want - side) * Math.min(1, dt * 3)
      const cx = clamp(tipX + side * (size.fig * 0.5 + 4), size.fig * 0.5 + 4, w - size.fig * 0.5 - 4)
      const riderX = cx - size.w * 0.5
      const riderY = tipY - mr.top + 22 - feetY

      // 1) the big one holds his place, shrinks toward his head and melts into the small one
      const W = 9
      progV += (W * W * (target() - prog) - 2 * W * progV) * dt
      prog = clamp(prog + progV * dt)
      const ba = big.getBoundingClientRect()
      const kb = ba.width / HERO_RIG.width
      const small = clamp((MINI_HEAD * k) / (BIG_HEAD * kb), 0.2, 0.8)
      const shrink = ease(clamp(prog / 0.62))
      const melt = smooth(clamp((prog - 0.38) / 0.34))
      const bigScale = mix(1, small, shrink)
      // cancel the page's scroll (and the hero's own lift), so he stays put on screen while he changes,
      // drifting up a little; once he is small and gone the big one scrolls away with the page
      const lift = Number(gsap.getProperty(big, 'y')) || 0
      const hold = clamp(window.scrollY - lift, 0, hero.offsetHeight * 0.72) - 40 * shrink
      bigInner.style.transform = `translate3d(0, ${hold.toFixed(1)}px, 0) scale(${bigScale.toFixed(4)})`
      bigInner.style.opacity = (1 - melt).toFixed(3)
      bigInner.style.visibility = melt > 0.999 ? 'hidden' : ''
      bigInner.style.pointerEvents = melt > 0.5 ? 'none' : ''
      const headX = ba.left - mr.left + HERO_RIG.headCenter.x * kb
      const headY = ba.top - mr.top + HERO_RIG.headCenter.y * kb + hold
      const sMatch = (BIG_HEAD * kb * bigScale) / (MINI_HEAD * k)
      const pop = 1 + Math.sin(Math.PI * melt) * 0.05
      const matchX = headX - miniHead.x * sMatch * pop
      const matchY = headY - miniHead.y * sMatch * pop

      // 2) the small one walks down to the tip of the line
      const p2 = ease(clamp((prog - 0.72) / 0.28))
      let x = mix(matchX, riderX, p2)
      let y = mix(matchY, riderY, p2)
      let s = mix(sMatch * pop, 1, p2)
      // 3) and lands on the contact board at the end
      // lands as the slot comes into view, and fully by the end of the page
      const cs = slot.getBoundingClientRect()
      const rest = document.documentElement.scrollHeight - vh - window.scrollY
      const c = ease(Math.max(clamp((vh * 0.95 - cs.top) / (vh * 0.5)), clamp(1 - (rest - 30) / (vh * 0.55))))
      x = mix(x, cs.left - mr.left, c)
      y = mix(y, cs.top - mr.top, c)
      s = mix(s, cs.width / size.w, c)
      const riding = p2 * (1 - c)

      ride += ((riding < 0.97 || riderState.visible ? 1 : 0) - ride) * 0.12
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${s.toFixed(4)})`
      el.style.opacity = (melt * ride).toFixed(3)

      // the moment he becomes small, a happy little reaction
      if (melt > 0.95 && !wasSmall) { wasSmall = true; av.current?.mini()?.wink() }
      if (melt < 0.2) wasSmall = false
      if (c > 0.85 && !landed) { landed = true; react('wave'); react('happy') }
      if (c < 0.5) landed = false

      const r = el.getBoundingClientRect()
      const hx = r.left + r.width * 0.5
      const hy = r.top + r.height * 0.32
      // the cursor on the figure itself (not the room around it): a little sway and a smile
      const fx0 = r.left + r.width * (size.pad / size.w)
      const fx1 = r.right - r.width * (size.pad / size.w)
      const fy0 = r.top + r.height * (140 / (MINI_RIG.height + 140))
      const over = pointer.x > fx0 && pointer.x < fx1 && pointer.y > fy0 && pointer.y < r.bottom
      if (over && !wasOver && melt > 0.9 && clock - hoverAt > 1.6) {
        hoverAt = clock
        av.current?.mini()?.sway()
      }
      wasOver = over

      const moving = !parked && Math.abs(velocity) > 60 && riding > 0.4
      const glide = parked ? 0 : Math.hypot(vx, vy) * (riding > 0.4 ? 1 : 0)
      inp.walk = moving || glide > 120 ? clamp(Math.max(Math.abs(velocity), glide) / 1400, 0.4, 1) : 0
      inp.lean = moving ? clamp(velocity / 2600, -1, 1) * 0.45 : 0
      if (clock < thinkUntil) {
        inp.lookX = -0.6
        inp.lookY = -0.8
      } else if (moving) {
        inp.lookX = 0
        inp.lookY = Math.sign(velocity) * 0.45
      } else if (performance.now() - pointer.t < 4000) {
        inp.lookX = Math.tanh((pointer.x - hx) / (window.innerWidth * 0.28))
        inp.lookY = Math.tanh((pointer.y - hy) / (window.innerHeight * 0.38))
      } else if (parked) {
        // keeps his look while the scene plays
      } else {
        inp.lookX = Math.sin(clock * 0.45) * 0.5
        inp.lookY = Math.sin(clock * 0.31) * 0.2
      }
      inp.wave = clock < waveUntil ? 1 : 0
    }
    gsap.ticker.add(tick)

    const triggers = REACTIONS.map(([sel, rs]) =>
      ScrollTrigger.create({ trigger: sel, start: 'top 62%', onEnter: () => rs.forEach(react) }),
    )
    return () => {
      gsap.ticker.remove(tick)
      triggers.forEach((t) => t.kill())
      bigInner.style.transform = ''
      bigInner.style.opacity = ''
      bigInner.style.visibility = ''
      bigInner.style.pointerEvents = ''
    }
  }, [travel, scope])

  if (!travel) return null
  return (
    <div ref={box} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-[4] origin-top-left opacity-0 will-change-transform">
      <MiniAvatar ref={av} width={MW} driven />
    </div>
  )
}
