import { useEffect, useRef, useState } from 'react'
import { usePrefs } from '../lib/prefs'
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from '../lib/gsap'
import { Rough, arrowHead } from '../lib/rough'
import { GUTTER_L, ThreadPoint } from '../components/Thread'
import { useReducedMotion } from '../lib/useReducedMotion'

/*
  The pinned scene: a request travels React, API, SNS and SQS, Lambda, LLM and RAG,
  and finally the AWS bill. Each hop draws its box, lights it and swaps the story.
  Below 1024px the story cards sit under the diagram, so the diagram shrinks until
  the tallest card fits in the screen with it; on a screen too short for that (the
  diagram would be under 250px wide) the scene is not pinned and the six steps
  stack, the way they do with reduced motion, so no card is ever cut off.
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

export function Architecture() {
  const { t, lang } = usePrefs()
  const root = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  // too short a screen for the pinned scene: the steps stack instead
  const [stack, setStack] = useState(false)
  const still = reduce || stack
  const n = t.arch.nodes

  // below 1024px: how wide the diagram may be so the tallest card still fits under it
  useEffect(() => {
    const el = root.current
    const stage = el?.querySelector<HTMLElement>('[data-stage]')
    const grid = el?.querySelector<HTMLElement>('[data-grid]')
    const header = el?.querySelector<HTMLElement>('[data-head]')
    if (!el || !stage || !grid || !header) return
    const fit = () => {
      const tallest = Math.max(...[...el.querySelectorAll<HTMLElement>('[data-card]')].map((c) => c.offsetHeight))
      // the cards' box is as tall as the tallest card, so a long one is never centered half out of the stage
      stage.style.setProperty('--cards-h', `${48 + tallest}px`)
      if (reduce || window.innerWidth >= 1024) {
        stage.style.removeProperty('--diag-w')
        // from 1024px the cards sit beside the diagram: on a short screen (a 720px tall laptop) the scene
        // starts up to 32px higher, still under the nav, and keeps less room at its foot; if the tallest
        // card still would not fit, the steps stack here too
        const room = window.innerHeight - 112 - 24 - header.offsetHeight - 16
        const need = reduce ? 0 : Math.max(0, 48 + tallest - room + 6)
        const lift = Math.min(32, need)
        const trim = Math.min(16, need - lift)
        stage.style.setProperty('--stage-pt', `${112 - lift}px`)
        stage.style.setProperty('--stage-pb', `${24 - trim}px`)
        setStack(need - lift - trim > 0)
        return
      }
      // step counter row, and the room the cards' box keeps at least
      const cards = Math.max(48 + tallest, window.innerWidth >= 640 ? 340 : 300)
      // stage padding (96 top, 24 bottom), the grid's top padding and its gap
      const diagH = window.innerHeight - 168 - header.offsetHeight - cards - 6
      const w = Math.min(grid.clientWidth, 720, (diagH * W) / H)
      const fits = w >= 250
      stage.style.setProperty('--diag-w', fits ? `${Math.floor(w)}px` : 'min(100%, 720px)')
      setStack(!fits)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(grid)
    window.addEventListener('resize', fit)
    document.fonts?.ready.then(fit).catch(() => {})
    return () => { ro.disconnect(); window.removeEventListener('resize', fit) }
  }, [reduce, lang])
  // the thread and the pins measure again once the layout changes
  useEffect(() => { ScrollTrigger.refresh() }, [stack])
  const labels = [n.react, n.api, n.events, n.lambda, n.ai]

  useGSAP(
    () => {
      if (stack) return
      const q = gsap.utils.selector(root)
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const stage = q('[data-stage]')[0] as HTMLElement
        const packet = q('[data-packet]')[0]
        const cards = q('[data-card]')
        const dashes = q('[data-dash]')
        const counter = q('[data-counter]')[0] as HTMLElement | undefined

        gsap.set(q('[data-box] path, [data-arrow] path, [data-cloud] path, [data-tocloud] path, [data-scribble] path, [data-push] path'), { drawSVG: '0%' })
        gsap.set(q('[data-poll] > g'), { scaleX: 0, transformOrigin: '0% 50%' })
        gsap.set(q('[data-fill]'), { opacity: 0 })
        gsap.set(q('[data-node]'), { opacity: 0, y: 10 })
        gsap.set(q('[data-snote]'), { opacity: 0, scale: 1.35, rotate: 14 })
        gsap.set(q('[data-cloud-label], [data-poll-label]'), { opacity: 0 })
        gsap.set(cards, { opacity: 0, y: 26, filter: 'blur(6px)' })
        gsap.set(cards[0], { opacity: 1, y: 0, filter: 'blur(0px)' })
        gsap.set(packet, { x: ENTRY[0][0], y: ENTRY[0][1], opacity: 0, transformOrigin: '50% 50%' })

        const tl = gsap.timeline({
          defaults: { ease: 'power2.inOut' },
          scrollTrigger: {
            trigger: stage,
            start: 'top top',
            end: () => `+=${window.innerHeight * 0.9 * STEPS}`,
            pin: true,
            scrub: 0.8,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const step = Math.min(STEPS - 1, Math.floor(self.progress * STEPS * 0.999 + 0.08))
              dashes.forEach((d, i) => d.classList.toggle('on', i <= step))
              if (counter) counter.textContent = String(step + 1)
            },
          },
        })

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

        // Step 2 extras: polling gets crossed out, one event arrives instead.
        tl.to(q('[data-poll] > g'), { scaleX: 1, duration: 0.25, stagger: 0.05 }, 2.45)
          .to(q('[data-poll-label]'), { opacity: 1, duration: 0.2 }, 2.45)
          .to(q('[data-scribble] path'), { drawSVG: '100%', duration: 0.22 }, 2.75)
          .to(q('[data-push] path'), { drawSVG: '100%', duration: 0.3 }, 2.95)
          .to(q('[data-snote="events"]'), { opacity: 1, scale: 1, rotate: -5, duration: 0.3, ease: 'back.out(2)' }, 2.6)

        // Step 5: the last hop lands on the bill, and the AWS cloud wraps everything.
        tl.to(q('[data-tocloud] path'), { drawSVG: '100%', duration: 0.45 }, 5)
          .to(packet, { x: TO_CLOUD[3][0], y: TO_CLOUD[3][1], duration: 0.45 }, 5)
          .to(q('[data-cloud] path'), { drawSVG: '100%', duration: 0.7, ease: 'power1.inOut' }, 5.1)
          .to(q('[data-cloud-label]'), { opacity: 1, duration: 0.25 }, 5.5)
          .to(q('[data-snote="savings"]'), { opacity: 1, scale: 1, rotate: 4, duration: 0.3, ease: 'back.out(2)' }, 5.55)
          .to(cards[4], { opacity: 0, y: -26, filter: 'blur(6px)', duration: 0.3 }, 5.05)
          .to(cards[5], { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.35 }, 5.3)
          .to({}, { duration: 0.4 }, 5.8)

        // The whole board leans in a little across the scene.
        tl.fromTo(q('[data-diagram]'), { scale: 0.94 }, { scale: 1.02, ease: 'none', duration: STEPS }, 0)
      })
    },
    { scope: root, dependencies: [lang, reduce, stack], revertOnUpdate: true },
  )

  const cardBase = still ? 'relative' : 'absolute inset-x-0 top-0'

  return (
    <section id="arquitectura" ref={root} tabIndex={-1} className="relative z-[2] pt-24 outline-none sm:pt-32">
      {/* The thread arrives at the scene's corner and hands over to the red dot inside it. */}
      <div className="mx-auto h-px max-w-[1200px] px-5 sm:px-8">
        <div className="relative h-px">
          <ThreadPoint className={`${GUTTER_L} top-0`} />
          <ThreadPoint gap={!still} className={`${GUTTER_L} top-10`} />
        </div>
      </div>

      <div data-stage className={`relative ${still ? 'py-10' : 'h-[100dvh]'} overflow-hidden`}>
        <div className={`mx-auto flex max-w-[1200px] flex-col px-5 sm:px-8 ${still ? '' : 'h-full pb-6 pt-24 lg:pb-[var(--stage-pb,1.5rem)] lg:pt-[var(--stage-pt,7rem)]'}`}>
          <header data-head className="shrink-0">
            <h2 className="max-w-[20ch] text-[clamp(2.25rem,4.4vw,3.5rem)] font-extrabold leading-[1] tracking-[-0.04em]">{t.arch.title}</h2>
            <p className="mt-3 hidden max-w-[60ch] text-lg leading-relaxed text-[var(--ink-2)] sm:block">{t.arch.lead}</p>
          </header>
        <div data-grid className="grid min-h-0 flex-1 grid-rows-[auto_1fr] items-center gap-6 pt-6 lg:grid-cols-[1.3fr_0.7fr] lg:grid-rows-1 lg:gap-12 lg:pt-4">
          <div data-diagram className="relative mx-auto w-[var(--diag-w,min(100%,720px,calc((100dvh-330px)*760/560)))] origin-center" style={{ containerType: 'inline-size', aspectRatio: `${W} / ${H}` }}>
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
              <g data-packet className="text-[var(--red)]">
                <circle r="15" fill="currentColor" opacity="0.15" />
                <circle r="8" fill="currentColor" />
              </g>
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

          <div className={`relative self-start lg:self-center ${still ? '' : 'min-h-[max(300px,var(--cards-h,0px))] sm:min-h-[max(340px,var(--cards-h,0px))]'}`} aria-live="polite">
            {!still && (
              <div className="mb-5 flex items-center gap-3" aria-hidden="true">
                <span className="hand text-lg font-bold text-[var(--red)] marker">
                  {t.arch.stepLabel} <span data-counter>1</span> {t.arch.of} {STEPS}
                </span>
                <span className="flex gap-1.5">
                  {Array.from({ length: STEPS }, (_, i) => (
                    <i key={i} data-dash className="block h-1 w-6 rounded-full bg-[color-mix(in_srgb,var(--ink)_15%,transparent)] transition-colors duration-300 [&.on]:bg-[var(--red)]" />
                  ))}
                </span>
              </div>
            )}
            <div className={`relative ${still ? 'grid gap-10' : ''}`}>
              {t.arch.steps.map((s, i) => (
                <article key={i} data-card className={cardBase}>
                  <h3 className="text-[clamp(1.6rem,3vw,2.4rem)] font-extrabold leading-[1.04] tracking-[-0.03em]">{s.title}</h3>
                  <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-[var(--ink-2)] sm:text-lg">{s.body}</p>
                  {i === 2 && <PollingSketch label={n.polling} />}
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {s.tags.map((tag) => <li key={tag} className="tag">{tag}</li>)}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </div>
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
