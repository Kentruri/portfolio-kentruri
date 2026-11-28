import { Rough } from '../lib/rough'

// Ghosting: faint residue of earlier sessions on the board, half wiped by an
// eraser. Real words and small diagrams at very low contrast, never shapes.
// No figures here: the page claims no numbers the CV does not hold.
const NOTES = [
  ['sprint review', 'deploy viernes?', 'revisar logs'],
  ['sin polling', 'cola con reintentos', 'TODO caché'],
  ['medir latencia', 'migración lunes', 'feature flag'],
]

export function GhostMarks({ seed = 1, className = '', ...rest }: { seed?: number; className?: string; [k: `data-${string}`]: unknown }) {
  const r = (n: number) => {
    const x = Math.sin(seed * 999 + n * 77.7) * 10000
    return x - Math.floor(x)
  }
  const words = NOTES[seed % NOTES.length]
  const spots = [
    { x: 90 + r(1) * 140, y: 90 + r(2) * 80 },
    { x: 980 + r(3) * 180, y: 120 + r(4) * 90 },
    { x: 520 + r(5) * 200, y: 640 + r(6) * 90 },
  ]
  const box = { x: 1040 + r(7) * 120, y: 520 + r(8) * 80 }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1400 800"
      preserveAspectRatio="xMidYMid slice"
      className={`ghost-marks pointer-events-none absolute inset-0 h-full w-full text-[var(--ink-ghost)] ${className}`}
      {...rest}
    >
      {spots.map((s, i) => (
        <text key={i} x={s.x} y={s.y} fill="currentColor" fontFamily="Kalam, cursive" fontSize={34 - i * 3} transform={`rotate(${(r(i + 20) - 0.5) * 8} ${s.x} ${s.y})`}>
          {words[i]}
        </text>
      ))}
      <Rough shape={{ kind: 'rectangle', x: box.x, y: box.y, w: 150, h: 64 }} options={{ strokeWidth: 3, roughness: 1.6, seed: seed + 3 }} />
      <Rough shape={{ kind: 'line', x1: box.x - 150, y1: box.y + 32, x2: box.x - 8, y2: box.y + 32 }} options={{ strokeWidth: 3, roughness: 1.3, seed: seed + 4 }} />
      <Rough shape={{ kind: 'linearPath', points: [[box.x - 22, box.y + 22], [box.x - 6, box.y + 32], [box.x - 22, box.y + 42]] }} options={{ strokeWidth: 3, roughness: 1, seed: seed + 5 }} />
    </svg>
  )
}
