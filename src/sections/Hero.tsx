import { useRef } from 'react'
import { usePrefs } from '../lib/prefs'
import { gsap, MOTION_OK, SplitText, useGSAP } from '../lib/gsap'
import { Rough } from '../lib/rough'
import { GUTTER_R, ThreadPoint } from '../components/Thread'
import { HeroAvatar } from '../components/HeroAvatar'
import { GhostMarks } from '../components/GhostMarks'
import { scrollToId } from '../lib/smooth'

/*
  The hero: Kevin's name printed huge on the board and his toon self standing in
  front of it, in the middle, waving. When the visitor scrolls, the two lines of
  the name slide apart and his robot steps out to ride the red line.
*/
export function Hero() {
  const { t, lang } = usePrefs()
  const root = useRef<HTMLElement>(null)

  useGSAP(
    () => {
      const mm = gsap.matchMedia()
      mm.add(MOTION_OK, () => {
        const q = gsap.utils.selector(root)
        // the masks get room for descenders (.ch-mask in styles.css), so the j is never cut
        const split = SplitText.create(q('[data-name]'), { type: 'chars', mask: 'chars', charsClass: 'ch' })
        const tl = gsap.timeline({ delay: 0.1 })
        tl.from(split.chars, { yPercent: 135, duration: 1.05, stagger: 0.03, ease: 'expo.out' }, 0)
          // the rise in has its own wrapper: [data-avatar] carries the lift when leaving the hero, and a
          // touch scroll during the intro would otherwise record the rise's start (90px) as where he is
          .from(q('[data-avatar-rise]'), { y: 90, opacity: 0, duration: 1.25, ease: 'expo.out' }, 0.3)
          .from(q('[data-underline] path'), { drawSVG: '0%', duration: 0.9, ease: 'power2.inOut' }, 0.75)
          .from(q('[data-sub]'), { y: 18, opacity: 0, filter: 'blur(8px)', duration: 0.9, ease: 'expo.out' }, 0.9)
          .from(q('[data-cta] > *'), { y: 18, opacity: 0, duration: 0.8, stagger: 0.08, ease: 'expo.out' }, 1.0)
          .from(q('[data-note]'), { clipPath: 'inset(0 100% 0 0)', duration: 0.9, ease: 'power2.inOut' }, 1.6)
          .from(q('[data-note-arrow] path'), { drawSVG: '0%', duration: 0.7, ease: 'power2.inOut' }, 1.95)

        // leaving the hero: the name splits, the avatar rises a little and the side copy lifts away.
        // Below 1024px, where he stands under the name, he rises only a touch, so his head never
        // climbs over the name while it is still on screen.
        const out = gsap.timeline({ scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.6, invalidateOnRefresh: true } })
        out.to(q('[data-line="1"]'), { xPercent: -16, ease: 'none' }, 0)
          .to(q('[data-line="2"]'), { xPercent: 16, ease: 'none' }, 0)
          .to(q('[data-avatar]'), { y: () => (window.innerWidth >= 1024 ? -70 : -24), ease: 'none' }, 0)
          .to(q('[data-side]'), { y: -70, opacity: 0, ease: 'none' }, 0)
          .to(q('[data-ghost]'), { y: 90, ease: 'none' }, 0)
        return () => split.revert()
      })
    },
    { scope: root, dependencies: [lang], revertOnUpdate: true },
  )

  const sub = (
    <p data-sub className="max-w-[30ch] text-lg leading-relaxed text-[var(--ink-2)] sm:text-xl lg:text-lg xl:text-xl">
      {t.hero.sub}
    </p>
  )
  const cta = (
    <div data-cta className="flex flex-wrap gap-3">
      <a href="#contacto" className="btn btn-primary" onClick={(e) => { e.preventDefault(); scrollToId('contacto') }}>{t.hero.primary}</a>
      <a href="#proyectos" className="btn btn-ghost" onClick={(e) => { e.preventDefault(); scrollToId('proyectos') }}>{t.hero.secondary}</a>
    </div>
  )

  return (
    <section id="inicio" ref={root} tabIndex={-1} className="relative z-[2] overflow-x-clip outline-none">
      {/* clipped sideways only: while he changes into mini Kevin the big avatar may reach past the bottom */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <GhostMarks seed={11} className="opacity-100" data-ghost />
      </div>
      <div className="relative mx-auto flex min-h-[100dvh] max-w-[1280px] flex-col items-center px-5 pt-24 sm:px-8 lg:pt-[12vh]">
        <h1 className="relative z-[1] text-center font-extrabold tracking-[-0.055em] text-[var(--ink)]">
          {/* two lines on phones and tablets; one line from 1024px, above his head, so the whole name reads */}
          <span data-name data-line="1" className="block text-[clamp(4rem,14.2vw,12.5rem)] leading-[0.84] lg:inline-block lg:text-[min(8.2vw,13vh)] lg:leading-[1]">Kevin</span>
          <span data-name data-line="2" className="relative block text-[clamp(4rem,14.2vw,12.5rem)] leading-[0.84] lg:ml-[0.26em] lg:inline-block lg:text-[min(8.2vw,13vh)] lg:leading-[1]">
            Trujillo
          </span>
          <span className="pointer-events-none absolute -bottom-[0.32em] left-[6%] right-[2%] block h-[0.5em] text-[clamp(4rem,14.2vw,12.5rem)] lg:-bottom-[0.24em] lg:text-[min(8.2vw,13vh)]">
            <svg data-underline aria-hidden="true" viewBox="0 0 460 26" preserveAspectRatio="none" className="marker absolute left-0 top-0 h-[0.16em] w-full overflow-visible text-[var(--red)]">
              <Rough shape={{ kind: 'curve', points: [[2, 14], [120, 22], [260, 8], [456, 15]] }} options={{ strokeWidth: 3.4, roughness: 1.1, seed: 21 }} />
            </svg>
            <ThreadPoint className="right-0 top-[0.08em]" />
          </span>
        </h1>

        {/* phones and tablets: he stands right under his name, the top of his hair just under the red underline,
            so the whole name reads (0.022 of his width is his hair, the baseline sits 0.088 of the name size
            above the line's bottom), and the copy follows under him; from 1024px the name is one line and
            he stands under it, no taller than leaves the top of his hair below the name */}
        {/* The outer box places him; GSAP only moves [data-avatar] inside it. GSAP folds a CSS translate on
            the element it animates into its own transform once, so a class translate there stuck when a
            tablet turned across 1024px. Below 1024px he sits 8% of his width right, which puts his head,
            not the box with the waving hand, on the name's axis. */}
        <div className="relative z-[2] mt-[calc(-0.028*clamp(4rem,14.2vw,12.5rem)_-_0.022*min(80vw,420px))] w-[min(80vw,420px)] translate-x-[8%] lg:absolute lg:bottom-0 lg:left-1/2 lg:mt-0 lg:w-[min(42vw,calc(74vh*0.878),580px,calc((87vh_-_1.04*min(8.2vw,13vh))/1.117))] lg:-translate-x-1/2">
        <div data-avatar className="relative">
          <div data-avatar-rise>
            <div data-avatar-inner className="avatar-fade will-change-transform">
              <HeroAvatar label={t.hero.avatarAlt} />
            </div>
          </div>
          <div data-side className="pointer-events-none absolute left-[94%] top-[54%] hidden w-[200px] items-start gap-1 xl:flex">
            <svg data-note-arrow aria-hidden="true" viewBox="0 0 60 60" className="marker mt-4 h-11 w-11 shrink-0 -scale-x-100 overflow-visible text-[var(--green)]">
              <Rough shape={{ kind: 'curve', points: [[12, 56], [18, 30], [42, 10]] }} options={{ strokeWidth: 2.2, roughness: 1, seed: 5 }} />
              <Rough shape={{ kind: 'linearPath', points: [[28, 8], [43, 9], [39, 24]] }} options={{ strokeWidth: 2.2, roughness: 0.8, seed: 6 }} />
            </svg>
            <p data-note className="hand marker -rotate-3 text-[19px] font-bold leading-tight text-[var(--green)]">{t.hero.note}</p>
          </div>
        </div>
        </div>

        {/* phones and tablets: the copy sits under the avatar, never over him */}
        <div className="relative z-[3] mt-2 flex w-full flex-col items-center gap-7 pb-20 text-center lg:hidden">
          {sub}
          {cta}
        </div>
        {/* desktop: the copy flanks the avatar at its waist */}
        <div data-side className="absolute bottom-[12vh] left-8 z-[3] hidden lg:block">{sub}</div>
        <div data-side className="absolute bottom-[12vh] right-8 z-[3] hidden lg:block">{cta}</div>

        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <ThreadPoint className={`${GUTTER_R} top-[58%] hidden lg:block`} />
          <ThreadPoint className="right-[6%] bottom-[6%] hidden lg:block" />
          <ThreadPoint className="left-[8%] bottom-[-40px] hidden lg:block" />
          <ThreadPoint className="right-[10px] top-[36%] lg:hidden" />
          <ThreadPoint className="right-[10px] bottom-[24px] lg:hidden" />
        </div>
      </div>
    </section>
  )
}
