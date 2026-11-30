import { useRef, useState } from 'react'
import { ArrowUp, Copy, Check, DownloadSimple, GithubLogo, LinkedinLogo, PaperPlaneTilt } from '@phosphor-icons/react'
import { usePrefs } from '../lib/prefs'
import { gsap, MOTION_OK, SplitText, useGSAP } from '../lib/gsap'
import { Rough } from '../lib/rough'
import { ThreadPoint } from '../components/Thread'
import { CornerSlot, LandingSlot } from '../components/AvatarSlot'
import { EMAIL, LINKS } from '../content/copy'
import { scrollToTop } from '../lib/smooth'

export function Contact() {
  const { t, lang } = usePrefs()
  const root = useRef<HTMLElement>(null)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL)
    } catch {
      const r = document.createRange()
      const el = document.getElementById('email-text')
      if (el) { r.selectNodeContents(el); const s = getSelection(); s?.removeAllRanges(); s?.addRange(r) }
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2200)
  }

  useGSAP(
    () => {
      const q = gsap.utils.selector(root)
      gsap.matchMedia().add(MOTION_OK, () => {
        const split = SplitText.create(q('[data-title]'), { type: 'words,chars', mask: 'chars', charsClass: 'ch', wordsClass: 'whitespace-nowrap' })
        const tl = gsap.timeline({ scrollTrigger: { trigger: q('[data-board]')[0], start: 'top 82%', end: 'top 22%', scrub: 0.7 } })
        tl.fromTo(q('[data-frame] path'), { drawSVG: '0%' }, { drawSVG: '100%', ease: 'none', duration: 1 }, 0)
          .from(split.chars, { yPercent: 130, stagger: 0.025, duration: 0.5, ease: 'power3.out' }, 0.15)
          .from(q('[data-arrive]'), { clipPath: 'inset(0 100% 0 0)', duration: 0.4, ease: 'none' }, 0.7)
          .from(q('[data-sub]'), { y: 20, opacity: 0, duration: 0.4 }, 0.55)
          .from(q('[data-row] > *'), { y: 24, opacity: 0, stagger: 0.06, duration: 0.4 }, 0.65)
          .fromTo(q('[data-hl]'), { '--hl-w': '0%' }, { '--hl-w': '100%', duration: 0.35, ease: 'power2.inOut' }, 0.95)
        return () => split.revert()
      })
    },
    { scope: root, dependencies: [lang], revertOnUpdate: true },
  )

  return (
    <>
      <section id="contacto" ref={root} tabIndex={-1} className="relative z-[2] mx-auto max-w-[1100px] px-5 pb-24 pt-32 outline-none sm:px-8 sm:pb-32 sm:pt-44">
        {/* below 1280px the board keeps room at its bottom for the small mini Kevin, under the buttons */}
        <div data-board className="relative px-5 pb-[106px] pt-24 text-center sm:px-12 sm:pb-[130px] sm:pt-28 xl:pb-20">
          <LandingSlot className="absolute bottom-[6px] left-[2%] z-[3] hidden -translate-x-[18%] xl:block" />
          <CornerSlot className="absolute bottom-[6px] right-[2%] z-[3] xl:hidden" />
          <svg aria-hidden="true" viewBox="0 0 1000 520" preserveAspectRatio="none" className="marker pointer-events-none absolute inset-0 h-full w-full overflow-visible text-[var(--red)]">
            <g data-frame>
              <Rough shape={{ kind: 'rectangle', x: 6, y: 8, w: 988, h: 504 }} options={{ strokeWidth: 3, roughness: 1.7, seed: 301 }} />
            </g>
          </svg>
          <ThreadPoint className="left-0 top-[6%]" />
          <ThreadPoint className="left-[4%] top-[3%] md:left-[6%] md:top-[30%]" />
          <p data-arrive className="hand marker absolute left-[3%] top-[36%] hidden max-w-[10ch] -rotate-6 text-left text-lg font-bold leading-tight text-[var(--red)] xl:block">{t.contact.arrive}</p>
          <h2 data-title className="mx-auto max-w-[14ch] text-[length:clamp(min(2.75rem,calc(15vw_-_12px)),8vw,6rem)] font-extrabold leading-[0.95] tracking-[-0.045em]">
            {t.contact.title}
          </h2>
          <p data-sub className="mx-auto mt-7 max-w-[44ch] text-lg leading-relaxed text-[var(--ink-2)] sm:text-xl">{t.contact.sub}</p>

          <div data-row className="mt-10 flex flex-col items-center gap-4">
            <div className="relative flex max-w-full flex-wrap items-center justify-center gap-2">
              <span className="relative">
                <a id="email-text" data-hl href={`mailto:${EMAIL}`} className="hl relative break-all text-[clamp(14px,4.1vw,24px)] font-semibold text-[var(--ink)] no-underline">
                  {EMAIL}
                </a>
              </span>
              <button type="button" onClick={copy} className="btn btn-ghost !min-h-10 !px-3 !py-2 !text-sm" aria-describedby="copy-status">
                {copied ? <Check size={16} weight="bold" aria-hidden="true" /> : <Copy size={16} weight="bold" aria-hidden="true" />}
                {copied ? t.contact.copied : t.contact.copy}
              </button>
              <span id="copy-status" role="status" className="sr-only">{copied ? t.contact.copied : ''}</span>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <a href={`mailto:${EMAIL}`} className="btn btn-primary"><PaperPlaneTilt size={18} weight="bold" aria-hidden="true" /> {t.contact.primary}</a>
              <a href={LINKS.linkedin} target="_blank" rel="noreferrer" className="btn btn-ghost"><LinkedinLogo size={18} weight="bold" aria-hidden="true" /> {t.contact.linkedin}</a>
              <a href={LINKS.github} target="_blank" rel="noreferrer" className="btn btn-ghost"><GithubLogo size={18} weight="bold" aria-hidden="true" /> {t.contact.github}</a>
              <a href={LINKS.cv} download className="btn btn-ghost"><DownloadSimple size={18} weight="bold" aria-hidden="true" /> {t.contact.cv}</a>
            </div>
          </div>
        </div>
      </section>
      <footer className="relative z-[2] mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-5 pb-10 text-sm text-[var(--ink-3)] sm:flex-row sm:items-center sm:px-8">
        <p>{t.footer.line}. <span className="hand text-base">{t.footer.made}</span></p>
        <button type="button" onClick={scrollToTop} className="inline-flex items-center gap-1.5 rounded-lg py-1 font-semibold text-[var(--ink-2)] hover:text-[var(--ink)]">
          <ArrowUp size={16} weight="bold" aria-hidden="true" /> {t.footer.top}
        </button>
      </footer>
    </>
  )
}
