import { useEffect, useRef, useState } from 'react'
import { List, Moon, Sun, X } from '@phosphor-icons/react'
import { usePrefs } from '../lib/prefs'
import { scrollToId } from '../lib/smooth'
import { gsap } from '../lib/gsap'
import { Rough } from '../lib/rough'

export function Nav() {
  const { t, lang, setLang, theme, toggleTheme } = usePrefs()
  const [active, setActive] = useState<string>('')
  const [open, setOpen] = useState(false)
  const panelRef = useRef<HTMLDivElement>(null)
  const menuBtnRef = useRef<HTMLButtonElement>(null)

  // Current section, for the underline under its link.
  useEffect(() => {
    const navIds = new Set(t.nav.links.map((l) => l.id))
    // Watch every section, so the marker clears on the hero and on the contact board.
    const ids = ['inicio', ...t.nav.links.map((l) => l.id), 'contacto']
    const els = ids.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => { if (e.isIntersecting) setActive(navIds.has(e.target.id) ? e.target.id : '') })
      },
      { rootMargin: '-45% 0px -50% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [t])

  // Full height mobile panel: links arrive one after another.
  useEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    if (open) {
      document.documentElement.classList.add('menu-open')
      const items = panel.querySelectorAll('[data-item]')
      gsap.fromTo(panel, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power2.out' })
      gsap.fromTo(items, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.06, ease: 'expo.out', delay: 0.05 })
      ;(items[0] as HTMLElement | undefined)?.focus()
      const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    }
    document.documentElement.classList.remove('menu-open')
  }, [open])

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    setOpen(false)
    scrollToId(id)
  }

  const closeMenu = () => {
    setOpen(false)
    menuBtnRef.current?.focus()
  }

  return (
    <>
      <a href="#contenido" className="skip-link">{t.skip}</a>
      <header className="fixed inset-x-0 top-3 z-40 flex justify-center px-3 sm:top-4">
        <nav
          aria-label={t.nav.label}
          className="flex w-full max-w-[1120px] items-center gap-2 rounded-2xl bg-[color-mix(in_srgb,var(--board)_84%,transparent)] py-2 pl-4 pr-2 shadow-[0_1px_0_rgba(var(--shadow-rgb),0.06),0_14px_34px_-22px_rgba(var(--shadow-rgb),0.45)] backdrop-blur-xl sm:pl-5"
        >
          <a href="#inicio" onClick={go('inicio')} className="mr-auto flex items-center gap-2 rounded-lg font-bold tracking-tight no-underline text-[var(--ink)]">
            <span className="text-[15px]">Kevin Trujillo</span>
          </a>
          <ul className="hidden items-center gap-1 lg:flex">
            {t.nav.links.map((l) => (
              <li key={l.id} className="relative">
                <a
                  href={`#${l.id}`}
                  onClick={go(l.id)}
                  aria-current={active === l.id ? 'true' : undefined}
                  className={`block rounded-lg px-3 py-2 text-sm no-underline transition-colors duration-200 ${active === l.id ? 'text-[var(--ink)]' : 'text-[var(--ink-2)] hover:text-[var(--ink)]'}`}
                >
                  {l.label}
                </a>
                <svg aria-hidden="true" viewBox="0 0 100 8" preserveAspectRatio="none" className={`marker pointer-events-none absolute -bottom-0.5 left-3 h-2 w-[calc(100%-1.5rem)] text-[var(--red)] transition-opacity duration-300 ${active === l.id ? 'opacity-100' : 'opacity-0'}`}>
                  <Rough shape={{ kind: 'curve', points: [[2, 5], [40, 3], [70, 5.5], [98, 3.5]] }} options={{ strokeWidth: 2.2, roughness: 0.9, seed: 3 }} />
                </svg>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
            aria-label={t.nav.lang}
            className="grid h-10 min-w-10 place-items-center rounded-xl px-2 text-[13px] font-semibold tracking-wide text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
          >
            {lang === 'es' ? 'EN' : 'ES'}
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t.nav.toLight : t.nav.toDark}
            className="grid h-10 w-10 place-items-center rounded-xl text-[var(--ink-2)] transition-colors hover:text-[var(--ink)]"
          >
            {theme === 'dark' ? <Sun size={20} weight="bold" /> : <Moon size={20} weight="bold" />}
          </button>
          <a href="#contacto" onClick={go('contacto')} className="btn btn-primary hidden sm:inline-flex !min-h-10 !py-2.5 !text-sm">
            {t.nav.cta}
          </a>
          <button
            ref={menuBtnRef}
            type="button"
            className="grid h-10 w-10 place-items-center rounded-xl text-[var(--ink)] lg:hidden"
            aria-expanded={open}
            aria-controls="menu-panel"
            aria-label={open ? t.nav.close : t.nav.menu}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="relative block h-5 w-5">
              <List size={20} weight="bold" className={`absolute inset-0 transition-[opacity,transform] duration-300 ease-[var(--ease-out-strong)] ${open ? 'rotate-90 scale-75 opacity-0' : 'opacity-100'}`} />
              <X size={20} weight="bold" className={`absolute inset-0 transition-[opacity,transform] duration-300 ease-[var(--ease-out-strong)] ${open ? 'opacity-100' : '-rotate-90 scale-75 opacity-0'}`} />
            </span>
          </button>
        </nav>
      </header>

      <div
        id="menu-panel"
        ref={panelRef}
        hidden={!open}
        className="fixed inset-0 z-30 bg-[color-mix(in_srgb,var(--board)_94%,transparent)] px-6 pt-28 backdrop-blur-2xl lg:hidden"
        onClick={(e) => { if (e.target === e.currentTarget) closeMenu() }}
      >
        <ul className="flex flex-col gap-2">
          {t.nav.links.map((l) => (
            <li key={l.id}>
              <a data-item href={`#${l.id}`} onClick={go(l.id)} className="block rounded-xl py-3 text-4xl font-extrabold tracking-tight text-[var(--ink)] no-underline">
                {l.label}
              </a>
            </li>
          ))}
          <li className="mt-6">
            <a data-item href="#contacto" onClick={go('contacto')} className="btn btn-primary w-full !text-base">{t.nav.cta}</a>
          </li>
        </ul>
      </div>
    </>
  )
}
