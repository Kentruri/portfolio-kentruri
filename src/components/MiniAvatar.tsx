import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { gsap } from '../lib/gsap'
import { MINI_RIG as R } from '../data/miniRig'
import { createMini, MINI_SRC, miniCanvasSize, type Mini, type MiniInput } from '../lib/miniPuppet'
import { loadImages, trackPointer } from '../lib/puppet'
import { useReducedMotion } from '../lib/useReducedMotion'

export type MiniAvatarHandle = { mini: () => Mini | null; input: MiniInput }

/*
  Mini Kevin on its own canvas. Standing alone (the contact board on smaller
  screens) it idles: looks at the cursor, blinks, and waves when it comes into
  view or is hovered. The traveling one (Protagonist) drives the same input.
*/
export const MiniAvatar = forwardRef<MiniAvatarHandle, { width: number; className?: string; driven?: boolean }>(
  function MiniAvatar({ width, className = '', driven = false }, ref) {
    const canvas = useRef<HTMLCanvasElement>(null)
    const mini = useRef<Mini | null>(null)
    const input = useRef<MiniInput>({ walk: 0, lookX: 0, lookY: 0, wave: 0, lean: 0 })
    const reduced = useReducedMotion()
    const [live, setLive] = useState(false)
    const size = miniCanvasSize(width)

    useImperativeHandle(ref, () => ({ mini: () => mini.current, input: input.current }), [])

    useEffect(() => {
      if (reduced) return
      const cv = canvas.current
      const ctx = cv?.getContext('2d')
      if (!cv || !ctx) return
      const pointer = trackPointer()
      let disposed = false
      let onScreen = true
      let waveUntil = 0
      let clock = 0
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      cv.width = Math.round(size.w * dpr)
      cv.height = Math.round(size.h * dpr)
      const tick = (_t: number, dtMs: number) => {
        const m = mini.current
        if (!m || !onScreen) return
        const dt = Math.min(0.05, dtMs / 1000)
        clock += dt
        if (!driven) {
          const r = cv.getBoundingClientRect()
          const hx = r.left + r.width / 2
          const hy = r.top + r.height * 0.35
          const fresh = performance.now() - pointer.t < 4000
          input.current.lookX = fresh ? Math.tanh((pointer.x - hx) / (window.innerWidth * 0.3)) : Math.sin(clock * 0.5) * 0.5
          input.current.lookY = fresh ? Math.tanh((pointer.y - hy) / (window.innerHeight * 0.4)) : 0
          input.current.wave = clock < waveUntil ? 1 : 0
        }
        m.update(dt, input.current)
        ctx.imageSmoothingQuality = 'high'
        m.draw(ctx, size.scale * dpr, cv.width, cv.height)
      }
      loadImages(MINI_SRC).then((imgs) => {
        if (disposed) return
        mini.current = createMini(imgs)
        setLive(true)
        gsap.ticker.add(tick)
      }).catch(() => {})
      const io = new IntersectionObserver(([e]) => {
        if (e.isIntersecting && !onScreen) waveUntil = clock + 1.6
        onScreen = e.isIntersecting
      }, { rootMargin: '60px' })
      io.observe(cv)
      const hover = () => { if (!driven) mini.current?.sway() }
      cv.addEventListener('pointerenter', hover)
      return () => {
        disposed = true
        gsap.ticker.remove(tick)
        io.disconnect()
        cv.removeEventListener('pointerenter', hover)
        mini.current = null
      }
    }, [reduced, driven, size.w, size.h, size.scale])

    const k = size.scale
    return (
      <div className={`relative ${className}`} style={{ width: size.w, height: size.h }}>
        {!live && (
          <div className="absolute top-0" style={{ left: size.pad, width: R.width * k, height: R.height * k, transform: `translateY(${140 * k}px)` }}>
            {(['legL', 'legR', 'torso', 'armL', 'armR', 'head', 'face'] as const).map((key) => (
              <img key={key} src={MINI_SRC[key]} alt="" className="absolute inset-0 h-full w-full" draggable={false} />
            ))}
          </div>
        )}
        <canvas ref={canvas} className={`absolute inset-0 h-full w-full ${live ? '' : 'invisible'}`} />
      </div>
    )
  },
)
