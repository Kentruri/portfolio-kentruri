import { HERO_LAYERS as LB, HERO_RIG as R, HERO_WINK } from '../data/heroRig'
import type { Affine, AvatarFrame, AvatarImages, HeadPose } from './avatarGL'

/*
  Kevin's toon avatar as a puppet: this file decides how he moves, avatarGL.ts
  draws him.
  - the head turns toward the cursor continuously, eyes included, like a person,
    and settles with a little overshoot,
  - he blinks with real closed eyes, sometimes twice,
  - now and then he does something: a wink, a happy squint, a little nod,
  - the arm waves from the elbow on arrival, on hover and on click,
  - the whole figure breathes and sways a touch, head included, so the neck
    never slides on the shirt collar.
*/

/** big screens with dense pixels get the pictures made at twice the size */
export const HI_MEDIA = '(min-width: 1024px) and (min-resolution: 1.5dppx), (min-width: 1024px) and (-webkit-min-device-pixel-ratio: 1.5)'

export function puppetSrc(hi: boolean) {
  const v = (name: string) => `/avatar/hero-${name}${hi ? '@2x' : ''}.webp`
  return { body: v('body'), arm: v('arm'), headC: v('head-c'), eyesC: v('eyes-c'), headB: v('head-b'), depth: '/avatar/hero-depth.png' }
}

export function loadImages<T extends Record<string, string>>(srcs: T): Promise<Record<keyof T, HTMLImageElement>> {
  const keys = Object.keys(srcs) as (keyof T)[]
  return Promise.all(keys.map((k) => {
    const img = new Image()
    img.src = srcs[k]
    return img.decode().then(() => img)
  })).then((imgs) => Object.fromEntries(keys.map((k, i) => [k, imgs[i]])) as Record<keyof T, HTMLImageElement>)
}

export type Spring = { x: number; v: number }
export const S = (x = 0): Spring => ({ x, v: 0 })
// a stiff, slightly underdamped spring: quick, with a small settle
export function step(s: Spring, target: number, k: number, zeta: number, dt: number) {
  const c = 2 * Math.sqrt(k) * zeta
  s.v += (-k * (s.x - target) - c * s.v) * dt
  s.x += s.v * dt
}

const pointer = { x: 0, y: 0, t: -1e9 }
let bound = false
export function trackPointer() {
  if (bound || typeof window === 'undefined') return pointer
  bound = true
  const on = (e: PointerEvent) => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.t = performance.now() }
  window.addEventListener('pointermove', on, { passive: true })
  window.addEventListener('pointerdown', on, { passive: true })
  return pointer
}

/** a blink curve: quick close, short hold, softer open (seconds since it started) */
export function blinkCurve(k: number) {
  if (k < 0) return 0
  if (k < 0.055) { const u = k / 0.055; return u * u }
  if (k < 0.115) return 1
  if (k < 0.24) { const u = (k - 0.115) / 0.125; return 1 - u * (2 - u) }
  return 0
}

/** eyes: blinks on an uneven rhythm, sometimes twice, plus winks and happy squints on request */
export function createEyes() {
  let t = 0
  let next = 1.4 + Math.random() * 1.6
  let at = -1
  let winkAt = -10
  let happyAt = -10
  return {
    wink() { winkAt = t },
    happy() { happyAt = t },
    update(dt: number) {
      t += dt
      if (at < 0 && t > next) {
        at = t
        next = t + (Math.random() < 0.18 ? 0.3 : 2.2 + Math.random() * 3.3)
      }
      let b = 0
      if (at >= 0) {
        b = blinkCurve(t - at)
        if (t - at > 0.25) at = -1
      }
      const w = t - winkAt
      const wink = w < 0.07 ? Math.min(1, (w / 0.07) ** 2) : w < 0.42 ? 1 : Math.max(0, 1 - (w - 0.42) / 0.14)
      const h = t - happyAt
      const happy = h < 0.09 ? (h / 0.09) ** 2 : h < 0.95 ? 1 : Math.max(0, 1 - (h - 0.95) / 0.16)
      return { both: Math.max(b, happy), left: wink, happyOn: happy > 0.01 }
    },
  }
}

// 2D transforms in layer pixels; mul(m, n) applies n first, then m
const mul = (m: Affine, n: Affine): Affine => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
]
const move = (x: number, y: number): Affine => [1, 0, 0, 1, x, y]
const turn = (a: number): Affine => [Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0]
const about = (x: number, y: number, m: Affine) => mul(mul(move(x, y), m), move(-x, -y))

export type Puppet = ReturnType<typeof createPuppet>

export function createPuppet(imgs: AvatarImages) {
  const p = trackPointer()
  const head = { yaw: S(), pitch: S(), rot: S(), x: S(), y: S() }
  const arm = S(0)
  const eyes = createEyes()
  let t = 0
  let waveAt = -1e9
  let nodAt = -1e9
  let actionAt = 4 + Math.random() * 3
  let wanderAt = 0
  let wander = { x: 0, y: 0 }
  let blink = { both: 0, left: 0, happyOn: false }
  const pose: HeadPose = { yaw: 0, pitch: 0, roll: 0, dx: 0, dy: 0, blink: 0, wink: 0 }
  const frame: AvatarFrame = { body: move(0, 0), arm: move(0, 0), head: move(0, 0), pose }

  return {
    frame,
    wave() { waveAt = t },
    happy() { eyes.happy(); waveAt = t },
    wink() { eyes.wink() },
    /** dt in seconds; screen position of the head centre to aim the look */
    update(dt: number, headScreen: { x: number; y: number } | null) {
      t += dt
      let lx = 0
      let ly = 0
      if (performance.now() - p.t < 4000 && headScreen) {
        lx = Math.tanh((p.x - headScreen.x) / (window.innerWidth * 0.24))
        ly = Math.tanh((p.y - headScreen.y) / (window.innerHeight * 0.32))
      } else {
        if (t > wanderAt) {
          wanderAt = t + 1.4 + Math.random() * 2.6
          wander = Math.random() < 0.35 ? { x: 0, y: 0 } : { x: (Math.random() * 2 - 1) * 0.8, y: (Math.random() * 2 - 1) * 0.5 }
        }
        lx = wander.x
        ly = wander.y
      }
      if (t > actionAt) {
        actionAt = t + 5 + Math.random() * 5
        const r = Math.random()
        if (r < 0.4) eyes.wink()
        else if (r < 0.7) nodAt = t
        else { eyes.happy(); waveAt = t }
      }
      const nod = t - nodAt < 0.9 ? Math.sin(((t - nodAt) / 0.9) * Math.PI * 2) * 0.12 : 0
      // the head follows on springs: quick, with a soft overshoot, never a snap
      step(head.yaw, lx, 55, 0.72, dt)
      step(head.pitch, ly - nod * 4, 55, 0.72, dt)
      step(head.rot, lx * 2.5 + Math.sin(t * 0.7) * 0.6, 70, 0.6, dt)
      step(head.x, lx * 5, 70, 0.7, dt)
      step(head.y, ly * 5, 70, 0.7, dt)

      const w = t - waveAt
      const env = w < 0 ? 0 : w < 0.18 ? w / 0.18 : w < 1.1 ? 1 : Math.max(0, 1 - (w - 1.1) / 0.8)
      // at rest the arm sits exactly as drawn, so the joints are seamless; it only ever turns toward
      // the head from there (over the shoulder, never off it), so it never uncovers what it hides
      const swing = env * 5.5 * (1 + Math.sin(w * Math.PI * 2 * 2.3 - Math.PI / 2))
      step(arm, (1 + Math.sin(t * 1.25)) * 0.55 + swing, 160, 0.55, dt)
      blink = eyes.update(dt)
      // a natural range: enough to clearly follow the cursor, never showing the back of the head
      pose.yaw = head.yaw.x * 0.27
      pose.pitch = -head.pitch.x * 0.17
      pose.roll = (head.rot.x * Math.PI) / 180
      pose.dx = head.x.x
      pose.dy = head.y.x
      pose.blink = blink.both
      pose.wink = blink.left > blink.both ? blink.left : 0
      // the whole figure sways from its feet and breathes; the arm swings from the elbow on top
      const base = mul(about(R.width / 2, R.height, turn(Math.sin(t * 0.55) * 0.006)), about(R.width / 2, R.height, [1, 0, 0, 1 + Math.sin(t * 1.7) * 0.007, 0, 0]))
      frame.body = base
      frame.arm = mul(base, about(R.elbow.x, R.elbow.y, turn((-Math.max(0, arm.x) * Math.PI) / 180)))
      frame.head = base
    },
    /** without WebGL: the same figure drawn flat on a 2D canvas, the head turning only in the picture plane */
    draw2D(ctx: CanvasRenderingContext2D, scale: number) {
      const put = (m: Affine) => ctx.setTransform(scale * m[0], scale * m[1], scale * m[2], scale * m[3], scale * m[4], scale * m[5])
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
      put(frame.body)
      ctx.drawImage(imgs.body, LB.body.x, LB.body.y, LB.body.w, LB.body.h)
      put(frame.arm)
      ctx.drawImage(imgs.arm, LB.arm.x, LB.arm.y, LB.arm.w, LB.arm.h)
      put(mul(frame.head, mul(move(pose.dx, pose.dy), about(R.neck.x, R.neck.y, turn(pose.roll)))))
      ctx.drawImage(imgs.headC, LB.headC.x, LB.headC.y, LB.headC.w, LB.headC.h)
      drawClosed(ctx, imgs.eyesC, pose.blink, pose.wink, HERO_WINK.c, LB.eyesC)
    },
  }
}

/** fades the closed eyes in: both for a blink, or only the left one for a wink (box: where the picture goes, else at its own size) */
export function drawClosed(ctx: CanvasRenderingContext2D, img: HTMLImageElement, both: number, left: number, leftEye: { x: number; y: number; rx: number; ry: number }, box = { x: 0, y: 0, w: img.naturalWidth, h: img.naturalHeight }) {
  if (both > 0.01) {
    ctx.globalAlpha = Math.min(1, both)
    ctx.drawImage(img, box.x, box.y, box.w, box.h)
    ctx.globalAlpha = 1
  }
  if (left > 0.01 && left > both) {
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(leftEye.x, leftEye.y, leftEye.rx + 4, leftEye.ry + 4, 0, 0, Math.PI * 2)
    ctx.clip()
    ctx.globalAlpha = Math.min(1, left)
    ctx.drawImage(img, box.x, box.y, box.w, box.h)
    ctx.restore()
    ctx.globalAlpha = 1
  }
}
