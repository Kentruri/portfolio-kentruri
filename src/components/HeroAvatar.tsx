import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react'
import { gsap } from '../lib/gsap'
import { HERO_LAYERS as LB, HERO_RIG as R } from '../data/heroRig'
import { createAvatarGL, type AvatarGL } from '../lib/avatarGL'
import { createPuppet, HI_MEDIA, loadImages, puppetSrc, type Puppet } from '../lib/puppet'
import { useReducedMotion } from '../lib/useReducedMotion'

export type HeroAvatarHandle = { wave: () => void; happy: () => void }

/*
  The toon avatar standing in the hero, drawn by the GPU in one canvas
  (avatarGL.ts): body and waving arm as flat pictures, the head in real 3D,
  turning toward the cursor. Hover waves, click makes him smile with his eyes.
  Big, dense screens get the pictures made at twice the size. Without WebGL a 2D
  canvas draws him flat; with reduced motion he is the still picture.
*/
export const HeroAvatar = forwardRef<HeroAvatarHandle, { className?: string; label?: string; intro?: boolean }>(
  function HeroAvatar({ className = '', label, intro = true }, ref) {
    const wrap = useRef<HTMLDivElement>(null)
    const canvas = useRef<HTMLCanvasElement>(null)
    const glCanvas = useRef<HTMLCanvasElement>(null)
    const puppet = useRef<Puppet | null>(null)
    const reduced = useReducedMotion()
    const [mode, setMode] = useState<'still' | 'gl' | 'flat'>('still')
    const src = useMemo(() => puppetSrc(typeof window !== 'undefined' && window.matchMedia(HI_MEDIA).matches), [])

    useImperativeHandle(ref, () => ({ wave: () => puppet.current?.wave(), happy: () => puppet.current?.happy() }), [])

    useEffect(() => {
      if (reduced) return
      const el = wrap.current
      const cv = canvas.current
      const gcv = glCanvas.current
      if (!el || !cv || !gcv) return
      let disposed = false
      let onScreen = true
      let scale = 1
      let gl: AvatarGL | null = null
      let ctx: CanvasRenderingContext2D | null = null
      const fit = () => {
        const dpr = Math.min(2, window.devicePixelRatio || 1)
        const w = Math.round(el.offsetWidth * dpr)
        scale = w / R.width
        const h = Math.round(R.height * scale)
        if (gl) gl.resize(w, h)
        else if (ctx) {
          cv.width = w
          cv.height = h
          ctx.imageSmoothingQuality = 'high'
        }
      }
      const tick = (_t: number, dtMs: number) => {
        const pp = puppet.current
        if (!pp || !onScreen) return
        const r = el.getBoundingClientRect()
        const k = r.width / R.width
        pp.update(Math.min(0.05, dtMs / 1000), { x: r.left + R.headCenter.x * k, y: r.top + R.headCenter.y * k })
        if (gl) gl.render(pp.frame)
        else if (ctx) pp.draw2D(ctx, scale)
      }
      loadImages(src).then((imgs) => {
        if (disposed) return
        puppet.current = createPuppet(imgs)
        gl = createAvatarGL(gcv, imgs)
        if (!gl) ctx = cv.getContext('2d')
        if (!gl && !ctx) return
        fit()
        setMode(gl ? 'gl' : 'flat')
        gsap.ticker.add(tick)
        if (intro) gsap.delayedCall(1.1, () => puppet.current?.wave())
      }).catch(() => {})
      const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting }, { rootMargin: '120px' })
      io.observe(el)
      const ro = new ResizeObserver(fit)
      ro.observe(el)
      return () => {
        disposed = true
        gsap.ticker.remove(tick)
        io.disconnect()
        ro.disconnect()
        gl?.destroy()
        puppet.current = null
      }
    }, [reduced, intro, src])

    const pct = (b: { x: number; y: number; w: number; h: number }) => ({
      left: `${(b.x / R.width) * 100}%`,
      top: `${(b.y / R.height) * 100}%`,
      width: `${(b.w / R.width) * 100}%`,
      height: `${(b.h / R.height) * 100}%`,
    })

    return (
      <div
        ref={wrap}
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
        onPointerEnter={() => puppet.current?.wave()}
        onClick={() => puppet.current?.happy()}
        className={`relative aspect-[864/984] select-none ${className}`}
      >
        {mode === 'still' &&
          (['body', 'arm', 'headC'] as const).map((k) => (
            <img key={k} src={src[k]} alt="" className="absolute max-w-none" style={pct(LB[k])} draggable={false} fetchPriority={k === 'arm' ? 'auto' : 'high'} />
          ))}
        <canvas ref={canvas} className={`absolute inset-0 h-full w-full ${mode === 'flat' ? '' : 'invisible'}`} />
        <canvas ref={glCanvas} className={`pointer-events-none absolute inset-0 h-full w-full ${mode === 'gl' ? '' : 'invisible'}`} />
      </div>
    )
  },
)
