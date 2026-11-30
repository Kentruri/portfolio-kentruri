import { useRef } from 'react'
import { ArrowUpRight } from '@phosphor-icons/react'
import { usePrefs } from '../lib/prefs'
import { gsap, MOTION_OK, useGSAP } from '../lib/gsap'
import { Rough } from '../lib/rough'
import { GUTTER_L, ThreadPoint } from '../components/Thread'
import { CERTS, COURSES, DIPLOMA, GOALS } from '../data/certifications'

// a pointy-top hexagon, the shape of an AWS badge, drawn as a sketch
const hexagon = (cx: number, cy: number, r: number): [number, number][] =>
  Array.from({ length: 7 }, (_, i) => {
    const a = ((-90 + 60 * i) * Math.PI) / 180
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
  })

export function Certifications() {
  const { t, lang } = usePrefs()
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const q = gsap.utils.selector(root)
      gsap.matchMedia().add(MOTION_OK, () => {
        const items = q('[data-cert]')
        const tl = gsap.timeline({
          scrollTrigger: { trigger: q('[data-certs]')[0], start: 'top 92%', end: 'top 30%', scrub: 0.7 },
        })
        items.forEach((item, i) => {
          const disc = item.querySelector('[data-disc]')
          const ring = item.querySelectorAll('[data-ring] path')
          const text = item.querySelectorAll('[data-text] > *')
          // each disc is pressed onto the board from just below its spot: coming from above, it flew
          // over the section title while the scroll held it mid-way
          const from = { x: (i % 2 ? 1 : -1) * 30, y: 90 + (i % 3) * 30, rotate: (i % 2 ? 1 : -1) * (18 + i * 4), scale: 1.2, opacity: 0 }
          tl.fromTo(disc, from, { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1, ease: 'back.out(1.4)', duration: 0.6 }, i * 0.16)
            .fromTo(ring, { drawSVG: '0%' }, { drawSVG: '100%', ease: 'power2.inOut', duration: 0.35 }, i * 0.16 + 0.45)
            .fromTo(text, { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.3, stagger: 0.05 }, i * 0.16 + 0.4)
        })
        gsap.fromTo(q('[data-course]'), { y: 50, rotate: (i) => (i ? 6 : -6), opacity: 0 }, {
          y: 0, rotate: (i) => (i ? 1.2 : -1.4), opacity: 1, ease: 'none', stagger: 0.1,
          scrollTrigger: { trigger: q('[data-courses]')[0], start: 'top 95%', end: 'top 70%', scrub: 0.6 },
        })
      })
    },
    { scope: root, dependencies: [lang], revertOnUpdate: true },
  )

  return (
    <section id="certificaciones" ref={root} tabIndex={-1} className="relative z-[2] mx-auto max-w-[1200px] px-5 pt-28 outline-none sm:px-8 sm:pt-40">
      <div className="relative">
        <ThreadPoint className={`${GUTTER_L} top-3`} />
        <h2 className="text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold leading-none tracking-[-0.04em]">{t.certs.title}</h2>
      </div>

      <div className="relative">
        <ThreadPoint className={`${GUTTER_L} top-[96%]`} />
        <ul data-certs className="relative mt-16 grid grid-cols-2 gap-x-5 gap-y-14 sm:grid-cols-3 xl:grid-cols-6">
          {CERTS.map((c, i) => (
            <li key={c.id} data-cert className="flex flex-col items-center text-center">
              <div className="relative size-[132px] sm:size-[150px]">
                <svg data-ring aria-hidden="true" viewBox="0 0 170 170" className="marker absolute -inset-[13px] h-[calc(100%+26px)] w-[calc(100%+26px)] overflow-visible text-[var(--red)]">
                  <Rough shape={{ kind: 'ellipse', x: 85, y: 85, w: 162, h: 158 }} options={{ strokeWidth: 2.2, roughness: 1.3, seed: 100 + i }} />
                </svg>
                <div data-disc className="paper grid size-full place-items-center rounded-full">
                  <img src={c.badge} alt={`${c.name}, ${c.code}`} width={320} height={320} loading="lazy" decoding="async" className="size-[78%] object-contain" />
                </div>
              </div>
              <div data-text className="mt-6 grid justify-items-center gap-1">
                <h3 className="max-w-[18ch] text-[15px] font-bold leading-snug">{c.name}</h3>
                <p className="hand text-[17px] text-[var(--ink-2)]">
                  {c.code}, {c.issued}
                  {c.validUntil ? `, ${t.certs.validUntil} ${c.validUntil}` : ''}
                </p>
                {c.verify && (
                  <a href={c.verify} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 rounded-md text-sm font-semibold text-[var(--blue)] underline-offset-4 hover:underline">
                    {t.certs.verify} <ArrowUpRight size={14} weight="bold" aria-hidden="true" />
                  </a>
                )}
              </div>
            </li>
          ))}
          <li data-cert className="flex flex-col items-center text-center">
            <div className="relative size-[132px] sm:size-[150px]">
              <svg data-ring aria-hidden="true" viewBox="0 0 170 170" className="marker absolute -inset-[13px] h-[calc(100%+26px)] w-[calc(100%+26px)] overflow-visible text-[var(--green)]">
                <Rough shape={{ kind: 'ellipse', x: 85, y: 85, w: 162, h: 158 }} options={{ strokeWidth: 2.2, roughness: 1.3, seed: 140 }} />
              </svg>
              <div data-disc className="paper grid size-full place-items-center rounded-full p-4">
                <span className="hand text-center text-[21px] font-bold leading-tight text-[#23714a]">{t.certs.diploma}</span>
              </div>
            </div>
            <div data-text className="mt-6 grid justify-items-center gap-1">
              <h3 className="max-w-[18ch] text-[15px] font-bold leading-snug">{t.certs.diploma}</h3>
              <p className="hand text-[17px] text-[var(--ink-2)]">
                {t.certs.diplomaProgram}, {DIPLOMA.issuer}
              </p>
            </div>
          </li>
          {/* studying for it: a dashed sketch in dry marker, never a badge, so it cannot pass for an earned one */}
          {GOALS.map((g, k) => (
            <li key={g.id} data-cert className="flex flex-col items-center text-center">
              <div className="relative size-[132px] sm:size-[150px]">
                <svg data-ring aria-hidden="true" viewBox="0 0 170 170" className="marker absolute -inset-[13px] h-[calc(100%+26px)] w-[calc(100%+26px)] overflow-visible text-[var(--ink-3)]">
                  <Rough shape={{ kind: 'ellipse', x: 85, y: 85, w: 162, h: 158 }} options={{ strokeWidth: 2, roughness: 1.4, seed: 160 + k, disableMultiStroke: true }} dash="10 9" />
                </svg>
                <div data-disc aria-hidden="true" className="grid size-full place-items-center rounded-full">
                  <svg viewBox="0 0 120 120" className="marker col-start-1 row-start-1 size-[72%] overflow-visible text-[var(--ink-3)]">
                    <Rough shape={{ kind: 'linearPath', points: hexagon(60, 60, 54) }} options={{ strokeWidth: 2, roughness: 1.2, seed: 170 + k }} dash="7 6" />
                  </svg>
                  <span className="hand col-start-1 row-start-1 text-[19px] font-bold leading-tight text-[var(--ink-2)]">{g.code}</span>
                </div>
              </div>
              <div data-text className="mt-6 grid justify-items-center gap-1">
                <h3 className="max-w-[18ch] text-[15px] font-bold leading-snug">{g.name}</h3>
                <p className="hand text-[17px] text-[var(--ink-2)]">
                  {g.code}, {t.certs.studying}
                </p>
                <p className="text-[13px] font-semibold text-[var(--ink-3)]">
                  {t.certs.expected} {g.expected}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div data-courses className="relative mt-20 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
        <ThreadPoint className={`${GUTTER_L} bottom-0`} />
        <ThreadPoint className="left-[40%] -bottom-14" />
        <p className="hand text-xl font-bold text-[var(--ink-2)]">{t.certs.courses}</p>
        {COURSES.map((c) => (
          <a
            key={c.name}
            data-course
            href={c.url}
            target="_blank"
            rel="noreferrer"
            className="note group flex items-center gap-3 bg-[var(--note-blue)] px-4 py-3 no-underline transition-transform duration-300 ease-out-strong hover:-translate-y-1"
          >
            <span>
              <span className="block text-[15px] font-bold leading-tight">{c.name}</span>
              <span className="hand block text-[15px] opacity-75">{c.year ? `${c.issuer}, ${c.year}` : c.issuer}</span>
            </span>
            <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
          </a>
        ))}
      </div>
    </section>
  )
}
