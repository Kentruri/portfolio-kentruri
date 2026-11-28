import { memo, useMemo } from 'react'
import rough from 'roughjs'
import type { Options } from 'roughjs/bin/core'

// Hand drawn shapes rendered as plain React paths. A fixed seed keeps every
// stroke identical between renders, so GSAP can draw them without flicker.
const gen = rough.generator()

type Shape =
  | { kind: 'rectangle'; x: number; y: number; w: number; h: number }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number }
  | { kind: 'ellipse'; x: number; y: number; w: number; h: number }
  | { kind: 'curve'; points: [number, number][] }
  | { kind: 'path'; d: string }
  | { kind: 'linearPath'; points: [number, number][] }

type Props = { shape: Shape; options?: Options; className?: string; pathClassName?: string; dash?: string }

export const Rough = memo(function Rough({ shape, options, className, pathClassName, dash }: Props) {
  const paths = useMemo(() => {
    const o: Options = { stroke: 'currentColor', strokeWidth: 2.4, roughness: 1.4, bowing: 1.1, seed: 7, ...options }
    let d
    switch (shape.kind) {
      case 'rectangle': d = gen.rectangle(shape.x, shape.y, shape.w, shape.h, o); break
      case 'line': d = gen.line(shape.x1, shape.y1, shape.x2, shape.y2, o); break
      case 'ellipse': d = gen.ellipse(shape.x, shape.y, shape.w, shape.h, o); break
      case 'curve': d = gen.curve(shape.points, o); break
      case 'linearPath': d = gen.linearPath(shape.points, o); break
      default: d = gen.path(shape.d, o)
    }
    return gen.toPaths(d)
  }, [shape, options])
  return (
    <g className={className}>
      {paths.map((p, i) => (
        <path
          key={i}
          d={p.d}
          stroke={p.stroke === 'none' ? undefined : 'currentColor'}
          strokeWidth={p.strokeWidth}
          fill={p.fill && p.fill !== 'none' ? 'currentColor' : 'none'}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={dash}
          className={pathClassName}
        />
      ))}
    </g>
  )
})

// Arrow: a rough shaft plus two short head strokes.
export function arrowHead(x1: number, y1: number, x2: number, y2: number, len = 15): [number, number][][] {
  const a = Math.atan2(y2 - y1, x2 - x1)
  return [
    [[x2, y2], [x2 - len * Math.cos(a - 0.45), y2 - len * Math.sin(a - 0.45)]],
    [[x2, y2], [x2 - len * Math.cos(a + 0.45), y2 - len * Math.sin(a + 0.45)]],
  ]
}
