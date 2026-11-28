import { useLayoutEffect, useRef, useState } from 'react'
import { usePrefs } from '../lib/prefs'
import { gsap, MOTION_OK, useGSAP } from '../lib/gsap'
import { Rough } from '../lib/rough'
import { GUTTER_L, ThreadPoint } from '../components/Thread'
import { useReducedMotion } from '../lib/useReducedMotion'

const TILT = [-2.2, 1.6, -1.2]
const MAGNET = ['var(--blue)', 'var(--red)', 'var(--green)']
const LINE_Y = 46

function trackEnd(track: HTMLElement) {
  const cards = track.querySelectorAll<HTMLElement>('.exp-card')
  const last = cards[cards.length - 1]
  if (!last) return track.scrollWidth
  return last.offsetLeft + last.offsetWidth + parseFloat(getComputedStyle(track).paddingRight || '0')
}

/*
  A pinned horizontal pan: the jobs hang from a marker timeline like papers on
  a line. The line draws up to the red dot, which keeps pace at 60% of the screen.
*/
export function Experience() {
  const { t, lang } = usePrefs()
  const root = useRef<HTMLElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const [trackW, setTrackW] = useState(2400)

  useLayoutEffect(() => {
    const el = trackRef.current
    if (!el) return
    // Measure to the last sheet, never scrollWidth: the line's own svg would feed back into it.
    const ro = new ResizeObserver(() => setTrackW(Math.round(trackEnd(el))))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useGSAP(
    () => {
      const q = gsap.utils.selector(root)
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const track = trackRef.current!
        const pan = q('[data-pan]')[0] as HTMLElement
        const line = q('[data-line] path')
        const dot = q('[data-xdot]')[0]
        const cards = q('[data-job]')
        const dist = () => Math.max(0, trackEnd(track) - window.innerWidth)
        gsap.set(line, { drawSVG: '0%' })
        gsap.set(dot, { x: 20, y: LINE_Y })
        const proxy = { p: 0 }
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: pan,
            start: 'top top',
            end: () => `+=${dist() + window.innerHeight * 0.35}`,
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
          },
        })
        tl.to(track, { x: () => -dist(), ease: 'none', duration: 1 }, 0)
          .to(proxy, {
            p: 1, ease: 'none', duration: 1,
            onUpdate: () => {
              const w = trackEnd(track)
              const d = dist()
              const vw = window.innerWidth
              // the tip rides at 60% of the screen, then runs out to the last sheet at the end
              const lead = Math.max(0, w - 40 - (d + vw * 0.6))
              const extra = proxy.p > 0.8 ? ((proxy.p - 0.8) / 0.2) * lead : 0
              const x = Math.min(w - 40, proxy.p * d + vw * 0.6 + extra)
              gsap.set(dot, { x })
              gsap.set(line, { drawSVG: `0% ${Math.min(100, (x / w) * 100)}%` })
            },
          }, 0)
        const panTween = tl
        cards.forEach((card, i) => {
          gsap.fromTo(
            card,
            { rotate: TILT[i] + (i % 2 ? -9 : 9), y: 70, opacity: 0.2 },
            {
              rotate: TILT[i], y: 0, opacity: 1, ease: 'none',
              // finishes by 75%, so the last sheet (which rests near 66% on wide screens) lands fully
              scrollTrigger: { trigger: card, containerAnimation: panTween, start: 'left 100%', end: 'left 75%', scrub: 0.6 },
            },
          )
        })
        q('[data-date]').forEach((d) => {
          gsap.fromTo(d, { clipPath: 'inset(0 100% 0 0)' }, {
            clipPath: 'inset(0 0% 0 0)', ease: 'none',
            scrollTrigger: { trigger: d, containerAnimation: panTween, start: 'left 85%', end: 'left 60%', scrub: 0.5 },
          })
        })
      })
    },
    { scope: root, dependencies: [lang, reduce], revertOnUpdate: true },
  )

  return (
    <section id="experiencia" ref={root} tabIndex={-1} className="relative z-[2] pt-28 outline-none sm:pt-36">
      <header className="relative mx-auto max-w-[1200px] px-5 sm:px-8">
        <ThreadPoint className={`${GUTTER_L} top-2`} />
        <h2 className="text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold leading-none tracking-[-0.04em]">{t.exp.title}</h2>
        <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-[var(--ink-2)]">{t.exp.lead}</p>
        <ThreadPoint gap className={`${GUTTER_L} -bottom-6`} />
      </header>

      <div data-pan className={`relative ${reduce ? 'py-14' : 'h-[100dvh]'} overflow-hidden`}>
        <div
          ref={trackRef}
          className={`relative ${reduce ? 'mx-auto flex max-w-[1200px] flex-col gap-10 px-5 sm:px-8' : 'exp-track flex h-full w-max items-start pt-[22vh]'}`}
        >
          {!reduce && (
            <svg aria-hidden="true" className="marker pointer-events-none absolute left-0 overflow-visible text-[var(--blue)]" style={{ top: `calc(22vh + 46px - ${LINE_Y}px)` }} width={trackW} height={90} viewBox={`0 0 ${trackW} 90`}>
              <g data-line>
                <Rough
                  shape={{ kind: 'curve', points: Array.from({ length: 9 }, (_, i) => [((trackW - 40) * i) / 8 + 20, LINE_Y + (i % 2 ? 7 : -6)] as [number, number]) }}
                  options={{ strokeWidth: 3, roughness: 1.1, seed: 33, disableMultiStroke: true }}
                />
              </g>
              <g data-xdot className="text-[var(--red)]">
                <circle r="10" fill="currentColor" opacity="0.16" />
                <circle r="6" fill="currentColor" />
              </g>
            </svg>
          )}
          {t.exp.jobs.map((job, i) => (
            <article key={job.company} className="exp-card relative shrink-0">
              <p data-date className="hand marker mb-7 text-2xl font-bold text-[var(--blue)] sm:text-[26px]">{job.dates}</p>
              <div data-job className="paper relative p-6 sm:p-8" style={{ rotate: `${TILT[i]}deg` }}>
                <span aria-hidden="true" className="absolute -top-3.5 left-1/2 size-7 -translate-x-1/2 rounded-full shadow-[0_6px_10px_-4px_rgba(var(--shadow-rgb),0.55)]" style={{ background: MAGNET[i] }} />
                <h3 className="text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">{job.company}</h3>
                <p className="mt-1 text-[15px] font-semibold text-[#3e413f]">{job.role}</p>
                <p className="hand text-lg text-[#5a5d5b]">{job.place}</p>
                <ul className="mt-5 grid gap-2.5 text-[15px] leading-relaxed text-[#2a2c2b] sm:text-base">
                  {job.points.map((p) => (
                    <li key={p} className="relative pl-5">
                      <span aria-hidden="true" className="absolute left-0 top-[0.62em] h-[3px] w-2.5 rounded-full bg-[var(--red)]" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </div>
      <div className="mx-auto h-px max-w-[1200px] px-5 sm:px-8">
        <div className="relative h-px">
          <ThreadPoint className={`${GUTTER_L} top-0`} />
        </div>
      </div>
    </section>
  )
}
