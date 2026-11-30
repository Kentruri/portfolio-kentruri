import { useEffect, useRef } from 'react'
import { ScrollTrigger } from '../lib/gsap'
import { usePrefs } from '../lib/prefs'
import { feedRider } from '../lib/rider'

/*
  The event thread: one red marker line that runs down the whole board and
  draws itself as the visitor scrolls, with the red dot riding its tip. Every
  section places invisible anchors (ThreadPoint) for the line to pass through.
  An anchor marked "gap" ends a run, so pinned scenes can take the dot over.
  Each run is its own <path>: Chrome starts the dash pattern again at every
  subpath, so one path with several runs drew the later runs ahead of the dot.
*/

type Pt = { x: number; y: number; gap: boolean }
// one cubic of the path: start, two controls, end
type Seg = [number, number, number, number, number, number, number, number]

const TIP = 0.62 // the tip sits at 62% of the viewport height
const STEP = 5 // px of path per lookup sample

const r1 = (v: number) => +v.toFixed(1)
const between = (v: number, a: number, b: number) => Math.min(Math.max(v, Math.min(a, b)), Math.max(a, b))

function buildPath(points: Pt[]) {
  const runs: Pt[][] = [[]]
  for (const p of points) {
    runs[runs.length - 1].push(p)
    if (p.gap) runs.push([])
  }
  const ds: string[] = []
  const segs: Seg[] = []
  for (const run of runs) {
    if (run.length < 2) continue
    let x0 = r1(run[0].x)
    let y0 = r1(run[0].y)
    let d = `M${x0} ${y0}`
    for (let i = 0; i < run.length - 1; i++) {
      const p0 = run[i - 1] ?? run[i]
      const p1 = run[i]
      const p2 = run[i + 1]
      const p3 = run[i + 2] ?? p2
      // The controls stay between the two anchors' heights, in order, so no stretch of the line turns
      // back up: after a long run, a short step (the swing under the magnet pit) made the curve dive
      // past its anchor and loop back, and the dot went down and then up.
      const ay = between(p1.y + (p2.y - p0.y) / 7, p1.y, p2.y)
      const by = between(p2.y - (p3.y - p1.y) / 7, ay, p2.y)
      const s: Seg = [x0, y0, r1(p1.x + (p2.x - p0.x) / 9), r1(ay), r1(p2.x - (p3.x - p1.x) / 9), r1(by), r1(p2.x), r1(p2.y)]
      d += ` C${s[2]} ${s[3]} ${s[4]} ${s[5]} ${s[6]} ${s[7]}`
      segs.push(s)
      x0 = s[6]
      y0 = s[7]
    }
    ds.push(d)
  }
  return { ds, segs }
}

/*
  Points every STEP px along the path, computed from its own cubics. Asking the
  browser for each point (getPointAtLength) walks the whole path every time,
  which took about half a second on this long page at every refresh.
  `total` is the browser's length of all runs, so the dash offsets that draw
  the line and these points agree to the pixel.
*/
function samplePath(segs: Seg[], total: number) {
  // a fine polyline along the cubics (about 2 px apart) with its running length
  const px: number[] = []
  const py: number[] = []
  const pl: number[] = []
  let len = 0
  let lx = NaN
  let ly = NaN
  for (const [x0, y0, ax, ay, bx, by, x1, y1] of segs) {
    if (x0 !== lx || y0 !== ly) {
      // a new run starts here: the jump from the last run adds no length
      px.push(x0)
      py.push(y0)
      pl.push(len)
    }
    const hull = Math.hypot(ax - x0, ay - y0) + Math.hypot(bx - ax, by - ay) + Math.hypot(x1 - bx, y1 - by)
    const n = Math.max(4, Math.ceil(hull / 2))
    let qx = x0
    let qy = y0
    for (let i = 1; i <= n; i++) {
      const t = i / n
      const u = 1 - t
      const x = u * u * u * x0 + 3 * u * u * t * ax + 3 * u * t * t * bx + t * t * t * x1
      const y = u * u * u * y0 + 3 * u * u * t * ay + 3 * u * t * t * by + t * t * t * y1
      len += Math.hypot(x - qx, y - qy)
      px.push(x)
      py.push(y)
      pl.push(len)
      qx = x
      qy = y
    }
    lx = x1
    ly = y1
  }
  const n = Math.max(2, Math.ceil(total / STEP))
  const xs = new Float32Array(n + 1)
  const ys = new Float32Array(n + 1)
  const cumY = new Float32Array(n + 1)
  if (px.length < 2 || !len) return { xs, ys, cumY }
  const k = len / total
  let j = 1
  let maxY = -Infinity
  for (let i = 0; i <= n; i++) {
    const s = Math.min(total, i * STEP) * k
    while (j < pl.length - 1 && pl[j] < s) j++
    const l0 = pl[j - 1]
    const l1 = pl[j]
    const f = l1 > l0 ? Math.min(1, Math.max(0, (s - l0) / (l1 - l0))) : 1
    xs[i] = px[j - 1] + (px[j] - px[j - 1]) * f
    ys[i] = py[j - 1] + (py[j] - py[j - 1]) * f
    maxY = Math.max(maxY, ys[i])
    cumY[i] = maxY
  }
  return { xs, ys, cumY }
}

export function Thread({ scope }: { scope: React.RefObject<HTMLElement | null> }) {
  const svgRef = useRef<SVGSVGElement>(null)
  const linesRef = useRef<SVGGElement>(null)
  const dotRef = useRef<SVGGElement>(null)
  const { lang } = usePrefs()

  useEffect(() => {
    const main = scope.current
    const svg = svgRef.current
    const lines = linesRef.current
    const dot = dotRef.current
    if (!main || !svg || !lines || !dot) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    let total = 0
    // one path per run, with where it starts along the whole line
    let runs: { el: SVGPathElement; len: number; start: number; drawn: number }[] = []
    let cumY: Float32Array = new Float32Array(0)
    let xs: Float32Array = new Float32Array(0)
    let ys: Float32Array = new Float32Array(0)
    let mainTop = 0

    const compute = () => {
      const mr = main.getBoundingClientRect()
      mainTop = mr.top + window.scrollY
      const w = main.clientWidth
      // the line's own box counts in main's scroll height, so it goes flat before measuring: kept at
      // its old height, a page that got shorter (a window resized wider) stayed long, empty at the end
      svg.style.height = '0px'
      const h = main.scrollHeight
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
      svg.style.height = `${h}px`
      const anchors = [...main.querySelectorAll<HTMLElement>('[data-thread]')]
      // offsetTop/offsetLeft ignore transforms, so scrubbed sections do not bend the path
      const pos = (el: HTMLElement) => {
        let x = 0
        let y = 0
        let n: HTMLElement | null = el
        while (n && n !== main) {
          x += n.offsetLeft
          y += n.offsetTop
          n = n.offsetParent as HTMLElement | null
        }
        if (n !== main) {
          const r = el.getBoundingClientRect()
          return { x: r.left - mr.left, y: r.top - mr.top }
        }
        return { x, y }
      }
      const pts: Pt[] = anchors
        .filter((a) => a.offsetParent !== null)
        .map((a) => ({ ...pos(a), gap: a.dataset.thread === 'gap' }))
      const { ds, segs } = buildPath(pts)
      while (lines.childElementCount > ds.length) lines.lastElementChild!.remove()
      while (lines.childElementCount < ds.length) lines.appendChild(document.createElementNS('http://www.w3.org/2000/svg', 'path'))
      total = 0
      runs = ds.map((d, i) => {
        const el = lines.children[i] as SVGPathElement
        el.setAttribute('d', d)
        const len = el.getTotalLength()
        el.style.strokeDasharray = `${len} ${len}`
        const run = { el, len, start: total, drawn: -1 }
        total += len
        return run
      })
      ;({ xs, ys, cumY } = samplePath(segs, total))
      draw(window.scrollY)
    }

    const draw = (scroll: number, velocity = 0) => {
      if (!total) return
      if (reduce) {
        for (const run of runs) run.el.style.strokeDashoffset = '0'
        dot.style.opacity = '0'
        return
      }
      const target = scroll + window.innerHeight * TIP - mainTop
      // first sample whose running max y reaches the tip line
      let lo = 0
      let hi = cumY.length - 1
      while (lo < hi) {
        const mid = (lo + hi) >> 1
        if (cumY[mid] < target) lo = mid + 1
        else hi = mid
      }
      const len = Math.min(total, lo * STEP)
      for (const run of runs) {
        const drawn = Math.min(run.len, Math.max(0, len - run.start))
        if (drawn === run.drawn) continue
        run.drawn = drawn
        run.el.style.strokeDashoffset = `${run.len - drawn}`
      }
      const atEnd = lo >= cumY.length - 1
      const r = 11
      const clampX = (x: number) => Math.min(Math.max(x, r), main.clientWidth - r)
      const dx = clampX(xs[lo])
      dot.style.transform = `translate(${dx}px, ${ys[lo]}px)`
      const visible = !(len < 2 || (atEnd && target > ys[lo] + window.innerHeight * 0.5))
      // a pinned scene holds the dot: the line has ended above the tip line and its next
      // stretch starts below it. The rider parks on the tip line, where the line stopped.
      const gap = lo > 0 && !atEnd && ys[lo] - target > 24
      dot.style.opacity = visible && !gap ? '1' : '0'
      const i0 = Math.max(0, lo - 6)
      const i1 = Math.min(xs.length - 1, lo + 6)
      if (gap) feedRider(clampX(xs[lo - 1]), target, 0, 1, visible, velocity, true, window.innerHeight * TIP)
      else feedRider(dx, ys[lo], xs[i1] - xs[i0], ys[i1] - ys[i0], visible, velocity, false, ys[lo] + mainTop - scroll)
    }

    const st = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => draw(self.scroll(), self.getVelocity()) })
    const onRefresh = () => compute()
    ScrollTrigger.addEventListener('refresh', onRefresh)
    // images, fonts and videos settle in bursts: one refresh per burst, not one per change
    let refreshTimer = 0
    const ro = new ResizeObserver(() => {
      clearTimeout(refreshTimer)
      refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 120)
    })
    ro.observe(main)
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
    compute()

    return () => {
      clearTimeout(refreshTimer)
      st.kill()
      ScrollTrigger.removeEventListener('refresh', onRefresh)
      ro.disconnect()
    }
  }, [scope, lang])

  return (
    <>
    <svg
      ref={svgRef}
      aria-hidden="true"
      className="marker pointer-events-none absolute left-0 top-0 z-[1] w-full text-[var(--red)]"
      preserveAspectRatio="none"
    >
      <g ref={linesRef} fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      <g ref={dotRef} style={{ opacity: 0, willChange: 'transform' }}>
        <circle r="10" fill="currentColor" opacity="0.16" />
        <circle r="6" fill="currentColor" />
      </g>
    </svg>
    </>
  )
}

// Anchors that keep the line in the side gutters: 10px from the screen edge on phones,
// 22px outside the content column from sm up.
export const GUTTER_L = '-left-[10px] sm:-left-[22px]'
export const GUTTER_R = '-right-[10px] sm:-right-[22px]'

export function ThreadPoint({ className = '', gap = false, style }: { className?: string; gap?: boolean; style?: React.CSSProperties }) {
  return <span aria-hidden="true" data-thread={gap ? 'gap' : 'point'} className={`pointer-events-none absolute block h-px w-px ${className}`} style={style} />
}
