import { Fragment, useMemo, useRef } from 'react'
import { usePrefs } from '../lib/prefs'
import { gsap, MOTION_OK, useGSAP } from '../lib/gsap'
import { GUTTER_L, ThreadPoint } from '../components/Thread'

type Seg = { text: string; mark: boolean }

function segments(text: string, marks: string[]): Seg[] {
  const out: Seg[] = []
  let rest = text
  while (rest.length) {
    let first = -1
    let found = ''
    for (const m of marks) {
      const i = rest.indexOf(m)
      if (i !== -1 && (first === -1 || i < first)) { first = i; found = m }
    }
    if (first === -1) { out.push({ text: rest, mark: false }); break }
    if (first > 0) out.push({ text: rest.slice(0, first), mark: false })
    out.push({ text: found, mark: true })
    rest = rest.slice(first + found.length)
  }
  return out
}

const NOTE_COLORS = ['var(--note-yellow)', 'var(--note-mint)', 'var(--note-pink)', 'var(--note-blue)']
const NOTE_TILT = [-3, 2.5, -1.5, 3]

export function Manifesto() {
  const { t, lang } = usePrefs()
  const root = useRef<HTMLElement>(null)
  const segs = useMemo(() => segments(t.manifesto.text, t.manifesto.marks), [t])

  useGSAP(
    () => {
      const q = gsap.utils.selector(root)
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const words = q('[data-word]')
        gsap.set(words, { opacity: 0.22 })
        const tl = gsap.timeline({
          scrollTrigger: { trigger: q('[data-statement]')[0], start: 'top 78%', end: 'bottom 48%', scrub: 0.5 },
        })
        tl.to(words, { opacity: 1, duration: 0.25, stagger: 0.1, ease: 'power1.out' }, 0)
        q('[data-hl]').forEach((hl) => {
          const first = Number((hl as HTMLElement).dataset.hl)
          tl.fromTo(hl, { '--hl-w': '0%' }, { '--hl-w': '100%', duration: 0.6, ease: 'power2.inOut' }, first * 0.1 + 0.15)
        })

        // Notes get slapped onto the board as they scroll in, then settle at their tilt.
        q('[data-fact]').forEach((note, i) => {
          gsap.fromTo(
            note,
            { y: 140 + i * 30, rotate: (i % 2 ? 1 : -1) * (14 + i * 3), scale: 0.86, opacity: 0 },
            {
              y: 0, rotate: NOTE_TILT[i], scale: 1, opacity: 1, ease: 'none',
              scrollTrigger: { trigger: q('[data-facts]')[0], start: `top ${96 - i * 4}%`, end: `top ${62 - i * 4}%`, scrub: 0.6 },
            },
          )
        })
      })
    },
    { scope: root, dependencies: [lang], revertOnUpdate: true },
  )

  let wordIndex = 0
  return (
    <section ref={root} aria-label={lang === 'es' ? 'Sobre mí' : 'About me'} className="relative z-[2] mx-auto max-w-[1200px] px-5 py-28 sm:px-8 sm:py-36">
      <div className="relative">
        <ThreadPoint className={`${GUTTER_L} top-2`} />
        <p data-statement className="max-w-[22ch] text-[clamp(2rem,4.6vw,3.75rem)] font-bold leading-[1.08] tracking-[-0.035em] text-[var(--ink)]">
          {segs.map((s, si) => {
            const words = s.text.split(/(\s+)/)
            const startIndex = wordIndex
            const nodes = words.map((w, wi) => {
              if (!w.trim()) return <Fragment key={wi}>{w}</Fragment>
              wordIndex++
              return <span key={wi} data-word className="relative z-[1]">{w}</span>
            })
            if (!s.mark) return <Fragment key={si}>{nodes}</Fragment>
            return (
              <mark key={si} data-hl={startIndex} className="hl">
                {nodes}
              </mark>
            )
          })}
        </p>
        <ThreadPoint className={`${GUTTER_L} bottom-0`} />
      </div>

      <div className="relative mt-20 sm:mt-24">
      <ThreadPoint className="left-[10%] top-1/2" />
      <ThreadPoint className="right-[6%] top-[62%]" />
      <ul data-facts className="relative grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
        {t.manifesto.facts.map((f, i) => (
          <li
            key={f.label}
            data-fact
            className="note relative min-h-[150px] p-5 sm:min-h-[170px] sm:p-6"
            style={{ background: NOTE_COLORS[i], rotate: `${NOTE_TILT[i]}deg` }}
          >
            <span className="hand block text-lg font-bold opacity-70">{f.label}</span>
            <span className="mt-2 block text-lg font-semibold leading-snug tracking-tight sm:text-xl">{f.value}</span>
          </li>
        ))}
      </ul>
      </div>
      <ThreadPoint className="left-[34%] bottom-12" />
    </section>
  )
}
