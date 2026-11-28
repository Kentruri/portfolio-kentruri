import { MINI_RIG as R } from '../data/miniRig'
import { createEyes, drawClosed, S, step } from './puppet'

/*
  Mini Kevin: the chibi version of the avatar that travels beside the red line,
  like a small game hero. Rigid layers on springs: legs that step, arms that
  swing and wave (behind the torso, so a raised arm comes out of the sleeve), a
  head that looks at the cursor with the face sliding over it, real blinks and
  winks, hops with squash and stretch, and a little side to side sway with a
  smile when the cursor touches him. The canvas keeps room on both sides so a
  waving arm is never cut.
*/

/** room on each side of the figure, in layer pixels, for arms swung out */
export const MINI_PAD = 210

export const MINI_SRC = {
  legL: '/avatar/mini-leg-l.webp',
  legR: '/avatar/mini-leg-r.webp',
  torso: '/avatar/mini-torso.webp',
  armL: '/avatar/mini-arm-l.webp',
  armR: '/avatar/mini-arm-r.webp',
  head: '/avatar/mini-head.webp',
  face: '/avatar/mini-face.webp',
  closed: '/avatar/mini-face-closed.webp',
}
export type MiniImages = Record<keyof typeof MINI_SRC, HTMLImageElement>

export type MiniInput = {
  walk: number // 0 standing to 1 brisk
  lookX: number // -1..1
  lookY: number
  wave: number // 0..1
  lean: number // -1..1, tilts into fast scrolling
}

export type Mini = ReturnType<typeof createMini>

export function createMini(imgs: MiniImages) {
  const sp = { walk: S(), wave: S(), hx: S(), hy: S(), rot: S(), fx: S(), fy: S(), lean: S(), armL: S(), armR: S() }
  const eyes = createEyes()
  let t = 0
  let phase = 0
  let hopAt = -10
  let swayAt = -10
  let blink = { both: 0, left: 0, happyOn: false }

  const rot = (ctx: CanvasRenderingContext2D, img: HTMLImageElement, px: number, py: number, deg: number, dx = 0, dy = 0) => {
    ctx.save()
    ctx.translate(px + dx, py + dy)
    ctx.rotate((deg * Math.PI) / 180)
    ctx.translate(-px, -py)
    ctx.drawImage(img, 0, 0)
    ctx.restore()
  }

  return {
    hop() { hopAt = t },
    wink() { eyes.wink() },
    happy() { eyes.happy(); hopAt = t },
    /** a small happy sway, left then right, settling in about a second */
    sway() {
      if (t - swayAt < 1.1) return
      swayAt = t
      eyes.happy()
    },
    get hopping() { return t - hopAt < 0.72 },
    update(dt: number, inp: MiniInput) {
      t += dt
      step(sp.walk, inp.walk, 60, 0.9, dt)
      step(sp.wave, inp.wave, 80, 0.75, dt)
      step(sp.lean, inp.lean, 40, 0.8, dt)
      step(sp.hx, inp.lookX, 70, 0.65, dt)
      step(sp.hy, inp.lookY, 70, 0.65, dt)
      const walk = Math.max(0, Math.min(1, sp.walk.x))
      const wave = Math.max(0, Math.min(1, sp.wave.x))
      phase += dt * (2 + 10 * walk)
      const sw = Math.sin(phase)
      const hp = (t - hopAt) / 0.72
      const air = hp >= 0 && hp <= 1 ? Math.sin(hp * Math.PI) : 0
      // arms swing against the legs; the right one waves; both rise in a hop
      step(sp.armL, -sw * 11 * walk - air * 28, 120, 0.7, dt)
      step(sp.armR, sw * 11 * walk + air * 28 + wave * (34 + Math.sin(t * 13) * 14), 120, 0.7, dt)
      blink = eyes.update(dt)
    },
    draw(ctx: CanvasRenderingContext2D, scale: number, cw: number, ch: number) {
      const walk = Math.max(0, Math.min(1, sp.walk.x))
      const s = Math.sin(phase)
      const c = Math.cos(phase)
      // hop with squash and stretch
      const hp = (t - hopAt) / 0.72
      let hopY = 0
      let sq = 1
      if (hp >= 0 && hp <= 1) {
        // a soft hop: eased up and down, a little squash on take off and landing
        const e = hp < 0.5 ? 1 - (1 - hp * 2) ** 2 : 1 - ((hp - 0.5) * 2) ** 2
        hopY = -e * 70
        sq = hp < 0.12 ? 1 - Math.sin((hp / 0.12) * Math.PI) * 0.06 : hp > 0.86 ? 1 - Math.sin(((hp - 0.86) / 0.14) * Math.PI) * 0.07 : 1 + e * 0.03
      }
      const bob = -Math.abs(c) * 10 * walk + Math.sin(t * 2) * 1.5 * (1 - walk)
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, cw, ch)
      // the sway: rocking on his feet, left, right, a little left, and still (5 degrees at most)
      const su = (t - swayAt) / 1.05
      const sway = su > 0 && su < 1 ? -5 * Math.sin(su * Math.PI * 3) * (1 - su) ** 1.6 : 0
      // fit the figure into the canvas, feet at the bottom, room above for hops
      const k = scale
      ctx.setTransform(k, 0, 0, k, 0, 0)
      ctx.translate(MINI_PAD + R.feet.x, R.feet.y + 140)
      ctx.rotate(((sp.lean.x * 6 + s * 2.2 * walk + sway) * Math.PI) / 180)
      ctx.scale(1 / Math.sqrt(sq), sq)
      ctx.translate(-R.feet.x, -R.feet.y + hopY)

      // legs step: the lifted one comes up and tips forward
      const liftL = Math.max(0, s) * 18 * walk
      const liftR = Math.max(0, -s) * 18 * walk
      // the legs swing together; in a hop they stay together too (spread apart they would split at the crotch)
      rot(ctx, imgs.legL, R.hipL.x, R.hipL.y, s * 7 * walk, 0, -liftL)
      rot(ctx, imgs.legR, R.hipR.x, R.hipR.y, s * 7 * walk, 0, -liftR)

      ctx.save()
      ctx.translate(0, bob)
      rot(ctx, imgs.armL, R.shoulderL.x, R.shoulderL.y, sp.armL.x)
      rot(ctx, imgs.armR, R.shoulderR.x, R.shoulderR.y, -sp.armR.x)
      ctx.drawImage(imgs.torso, 0, 0)

      // head looks, the face slides further
      ctx.save()
      ctx.translate(R.neck.x + sp.hx.x * 8, R.neck.y + sp.hy.x * 6 + bob * 0.3)
      ctx.rotate(((sp.hx.x * 6 + Math.sin(t * 1.1) * 0.8 - sway * 0.35) * Math.PI) / 180)  // the head lags the sway a touch
      ctx.translate(-R.neck.x, -R.neck.y)
      ctx.drawImage(imgs.head, 0, 0)
      ctx.translate(sp.hx.x * 12, sp.hy.x * 8)
      ctx.drawImage(imgs.face, 0, 0)
      drawClosed(ctx, imgs.closed, blink.both, blink.left, R.eyes[0])
      ctx.restore()
      ctx.restore()
    },
  }
}

/** canvas size in CSS px for a given figure width: headroom for hops, room at the sides for the arms */
export function miniCanvasSize(width: number) {
  const scale = width / R.width
  return { w: Math.round((R.width + 2 * MINI_PAD) * scale), h: Math.round((R.height + 140) * scale), scale, pad: MINI_PAD * scale, fig: width }
}
