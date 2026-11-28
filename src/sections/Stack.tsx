import { useRef } from 'react'
import { usePrefs } from '../lib/prefs'
import { gsap, MOTION_OK, useGSAP } from '../lib/gsap'
import { GUTTER_L, ThreadPoint } from '../components/Thread'
import { MagnetPit } from '../components/MagnetPit'

const NOTE = ['var(--note-yellow)', 'var(--note-mint)', 'var(--note-pink)', 'var(--note-blue)', 'var(--note-yellow)', 'var(--note-mint)']
const TILT = [-2, 1.5, -1, 1.8, -1.6, 1.2]

export function Stack() {
  const { t, lang } = usePrefs()
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const q = gsap.utils.selector(root)
      gsap.matchMedia().add(MOTION_OK, () => {
        q('[data-group]').forEach((note, i) => {
          gsap.fromTo(
            note,
            { y: 90, x: i % 2 ? 40 : -40, rotate: TILT[i] * 6, opacity: 0 },
            {
              y: 0, x: 0, rotate: TILT[i], opacity: 1, ease: 'none',
              scrollTrigger: { trigger: note, start: 'top 98%', end: 'top 70%', scrub: 0.6 },
            },
          )
        })
        gsap.fromTo(q('[data-pit]'), { y: 60, opacity: 0, scale: 0.97 }, {
          y: 0, opacity: 1, scale: 1, ease: 'none',
          scrollTrigger: { trigger: q('[data-pit]')[0], start: 'top 95%', end: 'top 65%', scrub: 0.6 },
        })
      })
    },
    { scope: root, dependencies: [lang], revertOnUpdate: true },
  )

  return (
    <section id="stack" ref={root} tabIndex={-1} className="relative z-[2] mx-auto max-w-[1200px] px-5 pb-10 pt-28 outline-none sm:px-8 sm:pt-36">
      <div className="relative">
        <ThreadPoint className={`${GUTTER_L} top-3`} />
        <h2 className="text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold leading-none tracking-[-0.04em]">{t.stack.title}</h2>
        <p className="mt-5 max-w-[48ch] text-lg leading-relaxed text-[var(--ink-2)]">{t.stack.lead}</p>
      </div>
      <div className="relative mt-14 grid items-start gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
        <ThreadPoint className={`${GUTTER_L} bottom-0`} />
        <div className="relative">
        <ul className="relative grid grid-cols-1 gap-5 sm:grid-cols-2">
          {t.stack.groups.map((g, i) => (
            <li key={g.name} data-group className="note p-5" style={{ background: NOTE[i], rotate: `${TILT[i]}deg` }}>
              <h3 className="hand text-[22px] font-bold leading-none">{g.name}</h3>
              <p className="mt-2.5 text-[15px] leading-relaxed">{g.items}</p>
            </li>
          ))}
        </ul>
        </div>
        <div data-pit className="relative">
          <MagnetPit />
        </div>
      </div>
      <div className="relative h-20">
        <ThreadPoint className="left-[55%] top-[56px]" />
      </div>
    </section>
  )
}
