// Where the tip of the red thread is, written by Thread.tsx on every scroll update
// and read by the avatar that travels with it. Coordinates are relative to <main>.
// While a pinned scene holds the dot (`gap`), the tip is parked on the tip line at
// the last x the line had, so the avatar waits there on screen instead of chasing
// the line's next stretch below the fold.
// `sy` is where the tip sits on screen (viewport y), measured with the same scroll the
// line was drawn with, so a reader never mixes a fresh scroll with a stale tip.
export const riderState = { x: 0, y: 0, sy: 0, tx: 0, ty: 1, visible: false, velocity: 0, stamp: 0, gap: false }

if (import.meta.env.DEV && typeof window !== 'undefined') Object.assign(window, { __rider: riderState })

export function feedRider(x: number, y: number, tx: number, ty: number, visible: boolean, velocity: number, gap = false, sy = 0) {
  riderState.x = x
  riderState.y = y
  riderState.sy = sy
  riderState.tx = tx
  riderState.ty = ty
  riderState.visible = visible
  riderState.velocity = velocity
  riderState.gap = gap
  riderState.stamp = performance.now()
}
