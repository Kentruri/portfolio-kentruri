import { useSyncExternalStore } from 'react'
import { MiniAvatar } from './MiniAvatar'
import { miniCanvasSize } from '../lib/miniPuppet'

// From 1280 px with motion allowed, mini Kevin travels the whole page (Protagonist).
// Otherwise he simply stands on the contact board.
const TRAVEL = '(min-width: 1280px) and (prefers-reduced-motion: no-preference)'
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(TRAVEL)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}

export function useTravelMode() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(TRAVEL).matches, () => false)
}

export const SLOT_W = 112

// On smaller screens mini Kevin simply stands on top of the contact board.
export function AvatarSlot({ className = '' }: { className?: string }) {
  const travel = useTravelMode()
  const size = miniCanvasSize(SLOT_W)
  return (
    <div aria-hidden="true" className={className} style={{ width: size.w, height: size.h }}>
      {!travel && <MiniAvatar width={SLOT_W} />}
    </div>
  )
}

// Where the traveling mini Kevin lands at the end of the trip: standing on the board's
// bottom edge, at its left, so he is in full view even when the page is scrolled to the end
// (the top of the board is under the nav by then).
export function LandingSlot({ className = '' }: { className?: string }) {
  const size = miniCanvasSize(SLOT_W)
  return <div data-avatar-slot="contact" aria-hidden="true" className={`pointer-events-none ${className}`} style={{ width: size.w, height: size.h }} />
}
