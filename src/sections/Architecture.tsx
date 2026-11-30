import { useCallback, useEffect, useRef, useState } from 'react'
import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { usePrefs } from '../lib/prefs'
import { gsap, MOTION_OK, useGSAP } from '../lib/gsap'
import { Rough, arrowHead } from '../lib/rough'
import { GUTTER_L, ThreadPoint } from '../components/Thread'
import { useReducedMotion } from '../lib/useReducedMotion'

/*
  A request travels React, API, SNS and SQS, Lambda, LLM and RAG, and finally the
  AWS bill. It is a carousel of six steps, not a pinned scroll: the arrows, the
  step dashes, a swipe or the arrow keys move it, and the red dot travels the
  diagram to the step, drawing its box and swapping the story. The page keeps
  scrolling normally past it. With reduced motion the six steps simply stack.
*/

const W = 760
const H = 560
const BOXES = [
  { x: 20, y: 60 },
  { x: 290, y: 60 },
  { x: 560, y: 60 },
  { x: 560, y: 280 },
  { x: 290, y: 280 },
] as const
const BW = 200
const BH = 92
const COLORS = ['var(--ink)', 'var(--blue)', 'var(--ink)', 'var(--ink)', 'var(--green)']
const ARROWS: [number, number, number, number][] = [
  [224, 106, 286, 106],
  [494, 106, 556, 106],
  [660, 156, 660, 276],
  [556, 326, 494, 326],
]
const EXIT: [number, number][] = [[224, 106], [494, 106], [660, 156], [556, 326], [390, 376]]
const ENTRY: [number, number][] = [[16, 106], [286, 106], [556, 106], [660, 276], [494, 326]]
const CLOUD =
  'M 30 120 C -10 60, 40 0, 110 22 C 150 -18, 260 -8, 292 22 C 342 -14, 452 -8, 482 26 C 542 -8, 662 -4, 692 32 C 762 22, 792 92, 768 142 C 798 222, 790 332, 770 382 C 790 452, 740 522, 670 520 C 600 560, 420 558, 380 532 C 300 562, 140 560, 100 522 C 20 532, -22 462, 10 402 C -20 332, -10 200, 30 120 Z'
const TO_CLOUD: [number, number][] = [[390, 378], [340, 420], [250, 440], [150, 446]]
const STEPS = 6
// where each step comes to rest on the scene's timeline
const STOPS = [0.85, 1.85, 2.98, 3.85, 4.85, 6.2]

export function Architecture() {
  const { t, lang } = usePrefs()
  const root = useRef<HTMLElement>(null)
  const tlRef = useRef<gsap.core.Timeline | null>(null)
  const reduce = useReducedMotion()
  const still = reduce
  const [step, setStep] = useState(0)
  const stepRef = useRef(0)
  const n = t.arch.nodes

  // the cards stack on one spot, so their box is as tall as the tallest one
  useEffect(() => {
    const el = root.current
    const box = el?.querySelector<HTMLElement>('[data-cards]')
    if (!el || !box || still) return
    const fit = () => {
      const tallest = Math.max(...[...el.querySelectorAll<HTMLElement>('[data-card]')].map((c) => c.offsetHeight))
      box.style.minHeight = `${tallest}px`
    }
    fit()
    const ro = new ResizeObserver(fit)
    el.querySelectorAll('[data-card]').forEach((c) => ro.observe(c))
    document.fonts?.ready.then(fit).catch(() => {})
    return () => ro.disconnect()
  }, [still, lang])

  const goTo = useCallback((i: number) => {
    const next = Math.max(0, Math.min(STEPS - 1, i))
    const tl = tlRef.current
    if (tl) {
      const dist = Math.abs(STOPS[next] - tl.time())
      tl.tweenTo(STOPS[next], { duration: Math.min(1.3, 0.35 + dist * 0.28), ease: 'power2.inOut' })
    }
    stepRef.current = next
    setStep(next)
  }, [])

  const labels = [n.react, n.api, n.events, n.lambda, n.ai]

  useGSAP(
    () => {
      if (still) return
      const q = gsap.utils.selector(root)
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const packet = q('[data-packet]')[0]
        const cards = q('[data-card]')

        gsap.set(q('[data-box] path, [data-arrow] path, [data-cloud] path, [data-tocloud] path, [data-scribble] path, [data-push] path'), { drawSVG: '0%' })
        gsap.set(q('[data-poll] > g'), { scaleX: 0, transformOrigin: '0% 50%' })
        gsap.set(q('[data-fill]'), { opacity: 0 })
        gsap.set(q('[data-node]'), { opacity: 0, y: 10 })
        gsap.set(q('[data-snote]'), { opacity: 0, scale: 1.35, rotate: 14 })
        gsap.set(q('[data-cloud-label], [data-poll-label]'), { opacity: 0 })
        gsap.set(cards, { opacity: 0, y: 26, filter: 'blur(6px)' })
        gsap.set(cards[0], { opacity: 1, y: 0, filter: 'blur(0px)' })
        gsap.set(packet, { x: ENTRY[0][0], y: ENTRY[0][1], opacity: 0, transformOrigin: '50% 50%' })

        const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } })

        // Step 0: the request enters React.
        tl.to(packet, { opacity: 1, duration: 0.15 }, 0)
          .to(q('[data-box="0"] path'), { drawSVG: '100%', duration: 0.5 }, 0)
          .to(q('[data-node="0"]'), { opacity: 1, y: 0, duration: 0.3 }, 0.2)
          .to(q('[data-fill="0"]'), { opacity: 1, duration: 0.3 }, 0.35)
          .to(packet, { x: EXIT[0][0], y: EXIT[0][1], duration: 0.45 }, 0.35)

        for (let i = 1; i < 5; i++) {
          const at = i
          const [, , ax2, ay2] = ARROWS[i - 1]
          tl.to(q(`[data-arrow="${i - 1}"] path`), { drawSVG: '100%', duration: 0.4 }, at)
            .to(packet, { x: ax2, y: ay2, duration: 0.42 }, at)
            .to(q(`[data-box="${i}"] path`), { drawSVG: '100%', duration: 0.45 }, at + 0.25)
            .to(q(`[data-node="${i}"]`), { opacity: 1, y: 0, duration: 0.3 }, at + 0.4)
            .to(q(`[data-fill="${i}"]`), { opacity: 1, duration: 0.3 }, at + 0.5)
            .to(packet, { scale: 0.4, opacity: 0, duration: 0.1 }, at + 0.45)
            .set(packet, { x: EXIT[i][0], y: EXIT[i][1] }, at + 0.56)
            .to(packet, { scale: 1, opacity: 1, duration: 0.12 }, at + 0.62)
            .to(cards[i - 1], { opacity: 0, y: -26, filter: 'blur(6px)', duration: 0.3 }, at + 0.05)
            .to(cards[i], { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.35 }, at + 0.3)
        }

        // Step 2 extras: polling gets crossed out, one event arrives instead (done before step 3 starts).
        tl.to(q('[data-poll] > g'), { scaleX: 1, duration: 0.22, stagger: 0.05 }, 2.4)
          .to(q('[data-poll-label]'), { opacity: 1, duration: 0.2 }, 2.4)
          .to(q('[data-scribble] path'), { drawSVG: '100%', duration: 0.2 }, 2.62)
          .to(q('[data-push] path'), { drawSVG: '100%', duration: 0.26 }, 2.7)
          .to(q('[data-snote="events"]'), { opacity: 1, scale: 1, rotate: -5, duration: 0.28, ease: 'back.out(2)' }, 2.55)

        // Step 5: the last hop lands on the bill, and the AWS cloud wraps everything.
        tl.to(q('[data-tocloud] path'), { drawSVG: '100%', duration: 0.45 }, 5)
          .to(packet, { x: TO_CLOUD[3][0], y: TO_CLOUD[3][1], duration: 0.45 }, 5)
          .to(q('[data-cloud] path'), { drawSVG: '100%', duration: 0.7, ease: 'power1.inOut' }, 5.1)
          .to(q('[data-cloud-label]'), { opacity: 1, duration: 0.25 }, 5.5)
          .to(q('[data-snote="savings"]'), { opacity: 1, scale: 1, rotate: 4, duration: 0.3, ease: 'back.out(2)' }, 5.55)
          .to(cards[4], { opacity: 0, y: -26, filter: 'blur(6px)', duration: 0.3 }, 5.05)
          .to(cards[5], { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.35 }, 5.3)
          .to({}, { duration: 0.05 }, 6.15)

        // The whole board leans in a little across the six steps.
        tl.fromTo(q('[data-diagram]'), { scale: 0.94 }, { scale: 1.02, ease: 'none', duration: 6.2 }, 0)

        tlRef.current = tl
        // keep the step the visitor was on (a language switch rebuilds the scene)
        const resume = stepRef.current
        if (resume > 0) tl.time(STOPS[resume])
        // the first step draws itself when the scene comes into view
        const enter = gsap.timeline({
          scrollTrigger: {
            trigger: q('[data-diagram]')[0],
            start: 'top 75%',
            once: true,
            onEnter: () => { if (stepRef.current === 0 && tl.time() < STOPS[0]) tl.tweenTo(STOPS[0], { duration: 0.9 }) },
          },
        })
        return () => { enter.kill(); tl.kill(); tlRef.current = null }
      })
    },
    { scope: root, dependencies: [lang, still], revertOnUpdate: true },
  )

  // a horizontal swipe on the scene changes the step; vertical scrolling stays the page's
  const swipe = useRef<{ x: number; y: number } | null>(null)
  // touch and pen only: a mouse drag keeps selecting text, and the arrows are right there
  const onDown = (e: React.PointerEvent) => { swipe.current = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY } }
  const onUp = (e: React.PointerEvent) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x
    const dy = e.clientY - s.y
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.3) goTo(stepRef.current + (dx < 0 ? 1 : -1))
  }

  const cardBase = still ? 'relative' : 'absolute inset-x-0 top-0'

  return (
    <section id="arquitectura" ref={root} tabIndex={-1} className="relative z-[2] pt-28 outline-none sm:pt-40">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <header data-head className="relative">
          <ThreadPoint className={`${GUTTER_L} top-3`} />
          <h2 className="max-w-[20ch] text-[clamp(2.25rem,4.4vw,3.5rem)] font-extrabold leading-[1] tracking-[-0.04em]">{t.arch.title}</h2>
          <p className="mt-4 max-w-[60ch] text-lg leading-relaxed text-[var(--ink-2)]">{t.arch.lead}</p>
        </header>

        <div
          data-stage
          role={still ? undefined : 'region'}
          aria-roledescription={still ? undefined : 'carousel'}
          aria-label={t.arch.title}
          onKeyDown={(e) => {
            if (still) return
            if (e.key === 'ArrowRight') { e.preventDefault(); goTo(stepRef.current + 1) }
            if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(stepRef.current - 1) }
          }}
          onPointerDown={still ? undefined : onDown}
          onPointerUp={still ? undefined : onUp}
          onPointerCancel={() => { swipe.current = null }}
          className="relative mt-10 grid items-center gap-8 [touch-action:pan-y] lg:mt-14 lg:grid-cols-[1.3fr_0.7fr] lg:gap-12"
        >
          <ThreadPoint className={`${GUTTER_L} top-[30%]`} />
          <div data-diagram className="relative mx-auto w-full max-w-[720px] origin-center" style={{ containerType: 'inline-size', aspectRatio: `${W} / ${H}` }}>
            <svg viewBox={`0 0 ${W} ${H}`} className="marker absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
              <g data-cloud className="text-[var(--red)]">
                <Rough shape={{ kind: 'path', d: CLOUD }} options={{ strokeWidth: 2.2, roughness: 1.6, seed: 41 }} />
              </g>
              <g className="text-[var(--ink-3)] opacity-40">
                {BOXES.map((b, i) => (
                  <Rough key={i} shape={{ kind: 'rectangle', x: b.x, y: b.y, w: BW, h: BH }} options={{ strokeWidth: 1.4, roughness: 1.1, seed: 400 + i, disableMultiStroke: true }} dash="5 7" />
                ))}
                {ARROWS.map(([x1, y1, x2, y2], i) => (
                  <Rough key={`a${i}`} shape={{ kind: 'line', x1, y1, x2, y2 }} options={{ strokeWidth: 1.4, roughness: 0.8, seed: 420 + i, disableMultiStroke: true }} dash="5 7" />
                ))}
              </g>
              {BOXES.map((b, i) => (
                <g key={i} style={{ color: COLORS[i] }}>
                  <g data-fill={i}>
                    <Rough
                      shape={{ kind: 'rectangle', x: b.x + 8, y: b.y + 8, w: BW - 16, h: BH - 16 }}
                      options={{ stroke: 'none', fill: 'currentColor', fillStyle: 'hachure', hachureGap: 7, fillWeight: 1.4, roughness: 1.2, seed: 30 + i }}
                      className="opacity-[0.16]"
                    />
                  </g>
                  <g data-box={i}>
                    <Rough shape={{ kind: 'rectangle', x: b.x, y: b.y, w: BW, h: BH }} options={{ strokeWidth: 2.8, roughness: 1.5, seed: 10 + i }} />
                  </g>
                </g>
              ))}
              {ARROWS.map(([x1, y1, x2, y2], i) => (
                <g key={i} data-arrow={i} className="text-[var(--red)]">
                  <Rough shape={{ kind: 'line', x1, y1, x2, y2 }} options={{ strokeWidth: 2.6, roughness: 1.2, seed: 50 + i }} />
                  {arrowHead(x1, y1, x2, y2).map((pts, k) => (
                    <Rough key={k} shape={{ kind: 'linearPath', points: pts }} options={{ strokeWidth: 2.6, roughness: 0.8, seed: 60 + i * 2 + k }} />
                  ))}
                </g>
              ))}
              <g data-tocloud className="text-[var(--red)]">
                <Rough shape={{ kind: 'curve', points: TO_CLOUD }} options={{ strokeWidth: 2.4, roughness: 1, seed: 71 }} />
              </g>
              {!still && (
                <g data-packet className="text-[var(--red)]">
                  <circle r="15" fill="currentColor" opacity="0.15" />
                  <circle r="8" fill="currentColor" />
                </g>
              )}
            </svg>

            {BOXES.map((b, i) => (
              <div
                key={i}
                data-node={i}
                className="hand pointer-events-none absolute flex flex-col items-center justify-center text-center leading-none"
                style={{ left: `${(b.x / W) * 100}%`, top: `${(b.y / H) * 100}%`, width: `${(BW / W) * 100}%`, height: `${(BH / H) * 100}%`, color: COLORS[i] }}
              >
                <span className="text-[clamp(15px,3.3cqw,26px)] font-bold">{labels[i][0]}</span>
                <span className="arch-sub mt-1 px-1 text-[var(--ink-2)]">{labels[i][1]}</span>
              </div>
            ))}
            <p data-cloud-label className="hand marker pointer-events-none absolute left-[21%] top-[82%] w-[46%] text-[clamp(12px,2.7cqw,21px)] font-bold leading-tight text-[var(--red)]">
              {n.cloud}
            </p>
            <div data-snote="events" className="note hand pointer-events-none absolute right-[-2%] top-[-9%] w-[30%] bg-[var(--note-mint)] p-[1.6cqw] text-[clamp(12px,2.4cqw,19px)] font-bold leading-tight">
              {n.eventsNote}
            </div>
            <div data-snote="savings" className="note hand pointer-events-none absolute bottom-[3%] right-[3%] w-[28%] bg-[var(--note-yellow)] p-[1.6cqw] text-[clamp(13px,3cqw,24px)] font-bold leading-tight">
              {n.savingsNote}
            </div>
          </div>

          <div className="relative self-start lg:self-center">
            {!still && (
              <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-3">
                <span className="hand marker text-lg font-bold text-[var(--red)]" aria-live="polite">
                  {t.arch.stepLabel} {step + 1} {t.arch.of} {STEPS}
                </span>
                <ol className="flex gap-1">
                  {Array.from({ length: STEPS }, (_, i) => (
                    <li key={i}>
                      <button
                        type="button"
                        onClick={() => goTo(i)}
                        aria-label={`${t.arch.goToStep} ${i + 1}`}
                        aria-current={i === step ? 'step' : undefined}
                        className="group grid h-8 w-7 place-items-center rounded-md focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--blue)]"
                      >
                        <i className={`block h-1 w-6 rounded-full transition-colors duration-300 ${i <= step ? 'bg-[var(--red)]' : 'bg-[color-mix(in_srgb,var(--ink)_15%,transparent)] group-hover:bg-[color-mix(in_srgb,var(--ink)_35%,transparent)]'}`} />
                      </button>
                    </li>
                  ))}
                </ol>
              </div>
            )}
            <div data-cards className={`relative ${still ? 'grid gap-10' : ''}`}>
              {t.arch.steps.map((s, i) => (
                <article
                  key={i}
                  data-card
                  aria-hidden={!still && i !== step ? true : undefined}
                  aria-roledescription={still ? undefined : 'slide'}
                  className={`${cardBase} ${!still && i !== step ? 'pointer-events-none' : ''}`}
                >
                  <h3 className="text-[clamp(1.6rem,3vw,2.4rem)] font-extrabold leading-[1.04] tracking-[-0.03em]">{s.title}</h3>
                  <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-[var(--ink-2)] sm:text-lg">{s.body}</p>
                  {i === 2 && <PollingSketch label={n.polling} />}
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {s.tags.map((tag) => <li key={tag} className="tag">{tag}</li>)}
                  </ul>
                </article>
              ))}
            </div>
            {!still && (
              <div className="mt-7 flex items-center gap-3">
                <button type="button" onClick={() => goTo(step - 1)} disabled={step === 0} aria-label={t.arch.prevStep} className="press ring-btn disabled:opacity-30">
                  <CaretLeft size={20} weight="bold" aria-hidden="true" />
                </button>
                <button type="button" onClick={() => goTo(step + 1)} disabled={step === STEPS - 1} aria-label={t.arch.nextStep} className="press ring-btn disabled:opacity-30">
                  <CaretRight size={20} weight="bold" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
          <ThreadPoint className={`${GUTTER_L} top-[100%]`} />
        </div>
      </div>
    </section>
  )
}

// Polling (three dashed requests) gets crossed out; one pushed event replaces it.
function PollingSketch({ label }: { label: string }) {
  return (
    <div className="relative mt-5 h-[76px] w-full max-w-[320px]" aria-hidden="true">
      <svg viewBox="0 0 320 76" className="marker absolute inset-0 h-full w-full overflow-visible">
        <g className="text-[var(--ink)]">
          <Rough shape={{ kind: 'rectangle', x: 2, y: 18, w: 70, h: 40 }} options={{ strokeWidth: 2, roughness: 1.2, seed: 81 }} />
          <Rough shape={{ kind: 'rectangle', x: 236, y: 18, w: 82, h: 40 }} options={{ strokeWidth: 2, roughness: 1.2, seed: 82 }} />
        </g>
        <g data-poll className="text-[var(--ink-3)]">
          {[26, 38, 50].map((y, i) => (
            <Rough key={i} shape={{ kind: 'line', x1: 80, y1: y, x2: 226, y2: y }} options={{ strokeWidth: 1.6, roughness: 0.9, seed: 83 + i, disableMultiStroke: true }} dash="6 7" />
          ))}
        </g>
        <g data-scribble className="text-[var(--red)]">
          <Rough shape={{ kind: 'linearPath', points: [[110, 14], [196, 62], [118, 60], [200, 16]] }} options={{ strokeWidth: 2.4, roughness: 1.4, seed: 88 }} />
        </g>
        <g data-push className="text-[var(--green)]">
          <Rough shape={{ kind: 'line', x1: 230, y1: 70, x2: 80, y2: 70 }} options={{ strokeWidth: 2.6, roughness: 1, seed: 89 }} />
          {arrowHead(230, 70, 80, 70, 11).map((pts, k) => (
            <Rough key={k} shape={{ kind: 'linearPath', points: pts }} options={{ strokeWidth: 2.6, roughness: 0.7, seed: 90 + k }} />
          ))}
        </g>
      </svg>
      <span className="hand absolute left-[11px] top-[26px] text-sm font-bold">API</span>
      <span className="hand absolute left-[250px] top-[26px] text-sm font-bold">Shopify</span>
      <span data-poll-label className="hand absolute left-[124px] top-[-6px] text-sm text-[var(--ink-3)]">{label}</span>
    </div>
  )
}
