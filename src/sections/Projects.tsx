import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, CaretLeft, CaretRight, GithubLogo, HandGrabbing, Pause, Play, ShieldCheck, X } from '@phosphor-icons/react'
import { usePrefs } from '../lib/prefs'
import { gsap, MOTION_OK, useGSAP } from '../lib/gsap'
import { holdSmoothScroll } from '../lib/smooth'
import { useReducedMotion } from '../lib/useReducedMotion'
import { GUTTER_L, ThreadPoint } from '../components/Thread'
import { PROJECTS, type Project } from '../data/projects'
import { LINKS } from '../content/copy'

/*
  Projects: a ring of screens taped around a cylinder, one project per screen,
  turned one at a time (arrows, the numbers, dragging, or the arrow keys). The
  one in front plays its walkthrough, recorded while using the real product; the
  others wait with their posters, seen at an angle around the curve. Under the
  ring, the front project's story and its stills, which open in a full screen
  viewer (arrow keys, Esc). With reduced motion the ring jumps instead of turning
  and the video waits for a click.
*/

const TILT = [-1.4, 1, -0.6, 1.3, -1, 0.7]
const file = (id: string, name: string) => `/projects/${id}/${name}`

function Walkthrough({ p, label, playLabel, pauseLabel }: { p: Project; label: string; playLabel: string; pauseLabel: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const userPaused = useRef(false)
  const [playing, setPlaying] = useState(false)
  const reduced = useReducedMotion()

  useEffect(() => {
    const v = ref.current
    if (!v) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.45) {
          if (!reduced && !userPaused.current) v.play().catch(() => {})
        } else if (!v.paused) v.pause()
      },
      { threshold: [0, 0.45, 0.8] },
    )
    io.observe(v)
    return () => io.disconnect()
  }, [reduced])

  const toggle = () => {
    const v = ref.current
    if (!v) return
    if (v.paused) {
      userPaused.current = false
      v.play().catch(() => {})
    } else {
      userPaused.current = true
      v.pause()
    }
  }

  return (
    <div className="relative overflow-hidden rounded-[3px] bg-[var(--board-2)]">
      <video
        ref={ref}
        className="block aspect-[16/10] w-full object-cover"
        poster={file(p.id, 'poster.webp')}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        {/* VP9 is about a third of the size; Safari and older browsers take the H.264 file */}
        <source src={file(p.id, 'video.webm')} type='video/webm; codecs="vp9"' />
        <source src={file(p.id, 'video.mp4')} type="video/mp4" />
      </video>
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? pauseLabel : playLabel}
        className="press absolute bottom-3 right-3 grid size-10 place-items-center rounded-full bg-[rgba(20,22,26,0.72)] text-white backdrop-blur-sm hover:bg-[rgba(20,22,26,0.88)]"
      >
        {playing ? <Pause size={17} weight="fill" aria-hidden="true" /> : <Play size={17} weight="fill" aria-hidden="true" />}
      </button>
    </div>
  )
}

function Viewer({ view, setView }: { view: { p: Project; i: number } | null; setView: (v: { p: Project; i: number } | null) => void }) {
  const { t, lang } = usePrefs()
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (view && !d.open) {
      d.showModal()
      holdSmoothScroll(true)
    } else if (!view && d.open) d.close()
  }, [view])

  const close = useCallback(() => setView(null), [setView])
  const step = useCallback(
    (dir: number) => {
      if (!view) return
      const n = view.p.shots.length
      setView({ p: view.p, i: (view.i + dir + n) % n })
    },
    [view, setView],
  )

  const p = view?.p
  const i = view?.i ?? 0
  return (
    <dialog
      ref={ref}
      aria-label={p ? `${t.projects.shots} ${p.name}` : undefined}
      onClose={() => {
        holdSmoothScroll(false)
        close()
      }}
      onClick={(e) => e.target === e.currentTarget && close()}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') step(1)
        if (e.key === 'ArrowLeft') step(-1)
      }}
      className="viewer m-auto max-h-none max-w-none overflow-visible border-0 bg-transparent p-0 text-white"
    >
      {p && (
        <div className="relative flex w-[min(94vw,1500px)] flex-col items-center gap-4 px-2 sm:px-16">
          <img
            key={`${p.id}-${i}`}
            src={file(p.id, `s${i + 1}.webp`)}
            alt={p.shots[i][lang]}
            className="viewer-img max-h-[78vh] w-auto max-w-full rounded-[4px] shadow-[0_30px_80px_-20px_rgba(0,0,0,0.6)]"
          />
          <div className="flex w-full max-w-[1100px] items-baseline justify-between gap-4">
            <p className="text-[15px] leading-snug">{p.shots[i][lang]}</p>
            <p className="shrink-0 text-[13px] tabular-nums opacity-70">
              {i + 1} {t.projects.of} {p.shots.length}
            </p>
          </div>
          <button type="button" onClick={() => step(-1)} aria-label={t.projects.prev} className="press viewer-btn left-0 top-[40%] hidden sm:grid">
            <CaretLeft size={20} weight="bold" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => step(1)} aria-label={t.projects.next} className="press viewer-btn right-0 top-[40%] hidden sm:grid">
            <CaretRight size={20} weight="bold" aria-hidden="true" />
          </button>
          <div className="flex gap-3 sm:hidden">
            <button type="button" onClick={() => step(-1)} aria-label={t.projects.prev} className="press viewer-btn static grid">
              <CaretLeft size={20} weight="bold" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label={t.projects.next} className="press viewer-btn static grid">
              <CaretRight size={20} weight="bold" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      <button type="button" onClick={close} aria-label={t.projects.close} className="press viewer-btn fixed right-4 top-4 grid">
        <X size={20} weight="bold" aria-hidden="true" />
      </button>
    </dialog>
  )
}

export function Projects() {
  const { t, lang } = usePrefs()
  const root = useRef<HTMLElement>(null)
  const [view, setView] = useState<{ p: Project; i: number } | null>(null)
  const [active, setActive] = useState(0)

  useGSAP(
    () => {
      const q = gsap.utils.selector(root)
      gsap.matchMedia().add(MOTION_OK, () => {
        gsap.timeline({ scrollTrigger: { trigger: q('[data-ring]')[0], start: 'top 95%', end: 'top 45%', scrub: 0.6 } })
          .fromTo(q('[data-ring]'), { y: 80, opacity: 0 }, { y: 0, opacity: 1, ease: 'none' }, 0)
          .fromTo(q('[data-details]'), { y: 50, opacity: 0 }, { y: 0, opacity: 1, ease: 'none' }, 0.25)
      })
    },
    { scope: root, dependencies: [lang], revertOnUpdate: true },
  )

  const p = PROJECTS[active]
  return (
    <section id="proyectos" ref={root} tabIndex={-1} className="relative z-[2] mx-auto max-w-[1200px] px-5 pt-28 outline-none sm:px-8 sm:pt-40">
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <ThreadPoint className={`${GUTTER_L} top-3`} />
        <div>
          <h2 className="text-[clamp(2.25rem,5vw,3.75rem)] font-extrabold leading-none tracking-[-0.04em]">{t.projects.title}</h2>
          <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-[var(--ink-2)]">{t.projects.lead}</p>
        </div>
        <a href={LINKS.github} target="_blank" rel="noreferrer" className="btn btn-ghost w-fit">
          <GithubLogo size={18} weight="bold" aria-hidden="true" /> {t.projects.github}
        </a>
      </div>

      <div className="relative mt-12 sm:mt-16">
        <ThreadPoint className={`${GUTTER_L} top-24`} />
        <Ring active={active} setActive={setActive} />
        <div data-details className="relative mx-auto mt-10 max-w-[980px] sm:mt-12" aria-live="polite">
          <Details key={p.id} p={p} i={active} onOpen={(k) => setView({ p, i: k })} />
        </div>
        <ThreadPoint className={`${GUTTER_L} top-[100%]`} />
        <ThreadPoint className="left-[38%] -bottom-14" />
      </div>
      <Viewer view={view} setView={setView} />
    </section>
  )
}

const N = PROJECTS.length
const STEP = 360 / N
const wrap = (i: number) => ((i % N) + N) % N

/** the ring of screens: one face per project around a vertical axis, the active one in front */
function Ring({ active, setActive }: { active: number; setActive: (i: number) => void }) {
  const { t } = usePrefs()
  const reduced = useReducedMotion()
  const stage = useRef<HTMLDivElement>(null)
  const ring = useRef<HTMLDivElement>(null)
  const faces = useRef<(HTMLDivElement | null)[]>([])
  const st = useRef({ angle: 0, R: 600, faceW: 560 })
  const drag = useRef<{ x: number; a: number; lx: number; lt: number; v: number; moved: boolean } | null>(null)
  const activeRef = useRef(active)
  activeRef.current = active

  // place the faces around the ring and dim them with depth
  const apply = useCallback(() => {
    const { angle, R } = st.current
    if (ring.current) ring.current.style.transform = `translateZ(${(-R).toFixed(1)}px) rotateY(${angle.toFixed(3)}deg)`
    faces.current.forEach((f, i) => {
      if (!f) return
      const rel = ((((i * STEP + angle) % 360) + 540) % 360) - 180
      const a = Math.abs(rel)
      f.style.visibility = a > 112 ? 'hidden' : ''
      f.style.setProperty('--shade', Math.min(0.62, (a / 90) * 0.62).toFixed(3))
    })
  }, [])

  const layout = useCallback(() => {
    const f = faces.current[0]
    if (!f) return
    const w = f.offsetWidth
    st.current.faceW = w
    // the radius that fits N faces side by side around the circle, with a little air between them
    st.current.R = (w / (2 * Math.tan(Math.PI / N))) * 1.08
    faces.current.forEach((el, i) => {
      if (el) el.style.transform = `rotateY(${i * STEP}deg) translateZ(${st.current.R.toFixed(1)}px)`
    })
    apply()
  }, [apply])

  useLayoutEffect(() => {
    layout()
    const ro = new ResizeObserver(layout)
    if (stage.current) ro.observe(stage.current)
    return () => ro.disconnect()
  }, [layout])

  // turn to a face by the shortest way around
  const goTo = useCallback(
    (i: number, dur = 0.85) => {
      const cur = st.current.angle
      const base = -i * STEP
      const target = base + Math.round((cur - base) / 360) * 360
      gsap.to(st.current, { angle: target, duration: reduced ? 0 : dur, ease: 'expo.out', overwrite: true, onUpdate: apply })
      setActive(wrap(i))
    },
    [apply, reduced, setActive],
  )

  const onDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    gsap.killTweensOf(st.current)
    drag.current = { x: e.clientX, a: st.current.angle, lx: e.clientX, lt: performance.now(), v: 0, moved: false }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = e.clientX - d.x
    if (!d.moved && Math.abs(dx) > 6) {
      d.moved = true
      stage.current?.setPointerCapture(e.pointerId)
    }
    if (!d.moved) return
    // a drag the width of a screen turns the ring by one face
    const perPx = STEP / st.current.faceW
    st.current.angle = d.a + dx * perPx
    const now = performance.now()
    const dt = Math.max(1, now - d.lt)
    d.v = d.v * 0.6 + (((e.clientX - d.lx) * perPx) / dt) * 1000 * 0.4
    d.lx = e.clientX
    d.lt = now
    apply()
  }
  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    // a flick carries on: project the speed a little, then settle on the nearest face
    const projected = st.current.angle + Math.max(-STEP * 2.2, Math.min(STEP * 2.2, d.v * 0.22))
    goTo(Math.round(-projected / STEP), 0.9)
  }

  return (
    <div
      ref={stage}
      data-ring
      role="group"
      aria-roledescription="carousel"
      aria-label={t.projects.carousel}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); goTo(activeRef.current + 1) }
        if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(activeRef.current - 1) }
      }}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      className="ring-stage relative mx-auto select-none rounded-[6px] outline-none"
    >
      <div className="ring-view">
        <div ref={ring} className="ring">
          {PROJECTS.map((p, i) => {
            const on = i === active
            return (
              <div
                key={p.id}
                ref={(el) => { faces.current[i] = el }}
                className="ring-face"
                role="group"
                aria-roledescription="slide"
                aria-label={`${i + 1} ${t.projects.of} ${N}: ${p.name}`}
                aria-hidden={on ? undefined : true}
                inert={on ? undefined : true}
              >
                <figure className="paper relative h-full p-2 sm:p-2.5">
                  <span aria-hidden="true" className={`tape -top-3 h-7 w-24 ${i % 2 ? 'right-8 rotate-6' : 'left-8 -rotate-6'}`} />
                  {on ? (
                    <Walkthrough p={p} label={`${t.projects.video} ${p.name}`} playLabel={t.projects.play} pauseLabel={t.projects.pause} />
                  ) : (
                    <img src={file(p.id, 'poster.webp')} alt="" loading="lazy" decoding="async" draggable={false} className="block aspect-[16/10] w-full rounded-[3px] object-cover" />
                  )}
                </figure>
                {/* faces away from the front darken with depth, like a curve turning out of the light */}
                <span aria-hidden="true" className="ring-shade" />
                {!on && (
                  <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => goTo(i)} className="absolute inset-0 cursor-pointer rounded-[4px]" />
                )}
              </div>
            )
          })}
        </div>
      </div>
      <div className="relative z-[2] mt-6 flex items-center justify-center gap-3 sm:mt-8 sm:gap-5">
        <button type="button" onClick={() => goTo(active - 1)} aria-label={t.projects.prevProject} className="press ring-btn">
          <CaretLeft size={20} weight="bold" aria-hidden="true" />
        </button>
        <ol className="flex items-center gap-1 sm:gap-2">
          {PROJECTS.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={() => goTo(i)}
                aria-label={`${t.projects.goTo} ${p.name}`}
                aria-current={i === active ? 'true' : undefined}
                className={`press hand grid h-10 min-w-9 place-items-center rounded-full px-1.5 text-[20px] leading-none transition-colors duration-200 ${i === active ? 'text-[var(--red)]' : 'text-[var(--ink-3)] hover:text-[var(--ink)]'}`}
              >
                {String(i + 1).padStart(2, '0')}
              </button>
            </li>
          ))}
        </ol>
        <button type="button" onClick={() => goTo(active + 1)} aria-label={t.projects.nextProject} className="press ring-btn">
          <CaretRight size={20} weight="bold" aria-hidden="true" />
        </button>
      </div>
      <p className="mt-3 hidden items-center justify-center gap-1.5 text-[13px] text-[var(--ink-3)] sm:flex">
        <HandGrabbing size={15} weight="bold" aria-hidden="true" /> {t.projects.hint}
      </p>
    </div>
  )
}
/** the front project's story, under the ring */
function Details({ p, i, onOpen }: { p: Project; i: number; onOpen: (k: number) => void }) {
  const { t, lang } = usePrefs()
  return (
    <article className="details-in grid gap-8 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
      <div>
        <p className="hand text-[30px] leading-none text-[var(--red)]">{String(i + 1).padStart(2, '0')}</p>
        <h3 className="mt-2 text-[clamp(2.1rem,3.6vw,3rem)] font-extrabold leading-[0.95] tracking-[-0.035em]">{p.name}</h3>
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px] font-semibold text-[var(--ink-3)]">
          <span>{p.context[lang]}</span>
          <span aria-hidden="true" className="size-1 rounded-full bg-current opacity-60" />
          <span>{p.years[lang]}</span>
        </p>
        <p className="mt-5 max-w-[54ch] text-lg leading-relaxed text-[var(--ink-2)]">{p.summary[lang]}</p>
        <p className="mt-4 max-w-[54ch] text-[15px] leading-relaxed">
          <span className="font-semibold">{t.projects.fields.role}:</span> {p.role[lang]}
        </p>
      </div>
      <div className="lg:pt-10">
        <ul className="flex flex-wrap gap-2">
          {p.stack.map((s) => (
            <li key={s} className="tag">{s}</li>
          ))}
        </ul>
        <ul className="mt-6 grid grid-cols-3 gap-3" aria-label={`${t.projects.shots} ${p.name}`}>
          {p.shots.map((s, k) => (
            <li key={k} style={{ rotate: `${TILT[(k + i) % TILT.length]}deg` }}>
              <button
                type="button"
                onClick={() => onOpen(k)}
                aria-label={`${t.projects.open} ${k + 1}: ${s[lang]}`}
                className="press thumb group block w-full overflow-hidden rounded-[3px] bg-[var(--paper)] p-1"
              >
                <img src={file(p.id, `t${k + 1}.webp`)} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full rounded-[2px] object-cover object-top transition-transform duration-300 ease-out group-hover:scale-[1.05]" />
              </button>
            </li>
          ))}
        </ul>
        {p.note && (
          <p className="mt-5 flex max-w-[54ch] items-start gap-2 text-[13px] leading-snug text-[var(--ink-3)]">
            <ShieldCheck size={16} weight="bold" className="mt-px shrink-0" aria-hidden="true" />
            {p.note[lang]}
          </p>
        )}
        {p.links && (
          <div className="mt-6 flex flex-wrap gap-3">
            {p.links.map((l) => (
              <a key={l.href.en} href={l.href[lang]} target="_blank" rel="noreferrer" className="btn btn-ghost">
                {l.label[lang]} <ArrowUpRight size={16} weight="bold" aria-hidden="true" />
              </a>
            ))}
          </div>
        )}
      </div>
    </article>
  )
}
