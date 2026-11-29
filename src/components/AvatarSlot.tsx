import { useSyncExternalStore } from 'react'
import { MiniAvatar } from './MiniAvatar'
import { miniCanvasSize } from '../lib/miniPuppet'
import { useReducedMotion } from '../lib/useReducedMotion'

// From 1280 px with motion allowed, mini Kevin travels the whole page beside the red line (Protagonist).
// Below it, still with motion, a smaller one rides the screen edge by the line's tip (CompactRider).
// With reduced motion he simply stands where the trip would end, on the contact board.
const TRAVEL = '(min-width: 1280px) and (prefers-reduced-motion: no-preference)'
const COMPACT = '(max-width: 1279.98px) and (prefers-reduced-motion: no-preference)'

function useQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

export const useTravelMode = () => useQuery(TRAVEL)
export const useCompactMode = () => useQuery(COMPACT)

/** the desktop mini's figure width where he lands */
export const SLOT_W = 112
/** the small one is drawn at the tablet size (figure width) and scaled down on phones */
export const COMPACT_W = 52
/** the small one's figure width on this screen: 40 px on phones, 52 px from 640 px */
export const compactFigure = () => (window.matchMedia('(min-width: 640px)').matches ? 52 : 40)

// Where the traveling mini Kevin lands at the end of the trip on desktop: standing on the board's
// bottom edge, at its left, so he is in full view even when the page is scrolled to the end.
export function LandingSlot({ className = '' }: { className?: string }) {
  const reduced = useReducedMotion()
  const size = miniCanvasSize(SLOT_W)
  return (
    <div data-avatar-slot="contact" aria-hidden="true" className={`pointer-events-none ${className}`} style={{ width: size.w, height: size.h }}>
      {reduced && <MiniAvatar width={SLOT_W} />}
    </div>
  )
}

// Where the small one lands on phones and tablets: small, in the board's bottom-right corner,
// under the buttons (the board keeps room for him there, so he covers none of them).
// The box is his canvas at 40 px (phones) or 52 px (from 640 px) of figure.
export function CornerSlot({ className = '' }: { className?: string }) {
  const reduced = useReducedMotion()
  return (
    <div data-avatar-slot="corner" aria-hidden="true" className={`pointer-events-none h-[90px] w-[76px] sm:h-[117px] sm:w-[99px] ${className}`}>
      {reduced && (
        <div className="origin-top-left scale-[0.7692] sm:scale-100">
          <MiniAvatar width={COMPACT_W} />
        </div>
      )}
    </div>
  )
}
