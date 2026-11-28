import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { COPY, type Copy, type Lang } from '../content/copy'

type Theme = 'light' | 'dark'
type Prefs = { lang: Lang; t: Copy; setLang: (l: Lang) => void; theme: Theme; toggleTheme: () => void }

const Ctx = createContext<Prefs | null>(null)

function read(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}
function write(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* private mode: keep it in memory */ }
}

function initialLang(): Lang {
  const stored = read('kt-lang')
  if (stored === 'es' || stored === 'en') return stored
  return (navigator.language || 'es').toLowerCase().startsWith('es') ? 'es' : 'en'
}

function initialTheme(): Theme {
  const stored = read('kt-theme')
  if (stored === 'light' || stored === 'dark') return stored
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang)
  const [theme, setTheme] = useState<Theme>(initialTheme)

  useEffect(() => {
    const t = COPY[lang]
    document.documentElement.lang = lang
    document.title = t.meta.title
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.meta.description)
  }, [lang])

  useEffect(() => {
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0f1316' : '#f3f4f1')
  }, [theme])

  // Follow the system until the visitor picks a board.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => { if (!read('kt-theme')) setTheme(mq.matches ? 'dark' : 'light') }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  const setLang = useCallback((l: Lang) => { write('kt-lang', l); setLangState(l) }, [])
  const toggleTheme = useCallback(() => {
    setTheme((prev) => { const next = prev === 'dark' ? 'light' : 'dark'; write('kt-theme', next); return next })
  }, [])

  const value = useMemo(() => ({ lang, t: COPY[lang], setLang, theme, toggleTheme }), [lang, setLang, theme, toggleTheme])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function usePrefs() {
  const v = useContext(Ctx)
  if (!v) throw new Error('usePrefs outside PrefsProvider')
  return v
}
