import Lenis from 'lenis'
import { gsap, ScrollTrigger } from './gsap'

let lenis: Lenis | null = null

// One Lenis instance, driven by the GSAP ticker so ScrollTrigger and Lenis share a clock.
export function startSmoothScroll() {
  if (lenis || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return null
  lenis = new Lenis({ lerp: 0.11, smoothWheel: true, wheelMultiplier: 0.95 })
  lenis.on('scroll', ScrollTrigger.update)
  if (import.meta.env.DEV) Object.assign(window, { __lenis: lenis, __ST: ScrollTrigger })
  const tick = (time: number) => lenis?.raf(time * 1000)
  // first in every frame: everything that reads the scroll afterwards (the avatars that
  // hold their place on screen, the thread) sees this frame's scroll, never the last one,
  // or they would shake by a frame's worth of scrolling
  gsap.ticker.add(tick, false, true)
  gsap.ticker.lagSmoothing(0)
  return () => {
    gsap.ticker.remove(tick)
    lenis?.destroy()
    lenis = null
  }
}

export function scrollToId(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  if (lenis) lenis.scrollTo(el, { offset: -24, duration: 1.4 })
  else el.scrollIntoView({ behavior: 'auto', block: 'start' })
  el.focus({ preventScroll: true })
}

export function scrollToTop() {
  if (lenis) lenis.scrollTo(0, { duration: 1.6 })
  else window.scrollTo({ top: 0 })
}

// Stops the page from scrolling under a modal (the screenshot viewer), and lets it go again.
export function holdSmoothScroll(hold: boolean) {
  if (hold) lenis?.stop()
  else lenis?.start()
}
