import { useEffect, useRef } from 'react'
import { PrefsProvider } from './lib/prefs'
import { startSmoothScroll } from './lib/smooth'
import { ScrollTrigger } from './lib/gsap'
import { Nav } from './components/Nav'
import { Thread } from './components/Thread'
import { Protagonist } from './components/Protagonist'
import { CompactRider } from './components/CompactRider'
import { Hero } from './sections/Hero'
import { Manifesto } from './sections/Manifesto'
import { Architecture } from './sections/Architecture'
import { Experience } from './sections/Experience'
import { Stack } from './sections/Stack'
import { Certifications } from './sections/Certifications'
import { Projects } from './sections/Projects'
import { Contact } from './sections/Contact'

function Page() {
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    const stop = startSmoothScroll()
    const onLoad = () => ScrollTrigger.refresh()
    window.addEventListener('load', onLoad)
    return () => { stop?.(); window.removeEventListener('load', onLoad) }
  }, [])

  return (
    <>
      <div className="board-sheen" aria-hidden="true" />
      <Nav />
      <main id="contenido" ref={main} tabIndex={-1} className="relative overflow-x-clip outline-none">
        <Thread scope={main} />
        <Protagonist scope={main} />
        <CompactRider scope={main} />
        <Hero />
        <Projects />
        <Manifesto />
        <Experience />
        <Stack />
        <Certifications />
        <Architecture />
        <Contact />
      </main>
    </>
  )
}

export default function App() {
  return (
    <PrefsProvider>
      <Page />
    </PrefsProvider>
  )
}
