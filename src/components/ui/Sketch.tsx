import { useEffect, useRef } from 'react'
import rough from 'roughjs'
import type { Options } from 'roughjs/bin/core'

type Shape =
  | { kind: 'ellipse'; x: number; y: number; w: number; h: number; o?: Options }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; o?: Options }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; o?: Options }
  | { kind: 'path'; d: string; o?: Options }

/**
 * Marker-pen doodles (circles, arrows, scribbled boxes) drawn with Rough.js, the way
 * old portal banners scribbled "NEW!" and "click here" over their art. A fixed seed keeps
 * the strokes identical on every render, so nothing jitters.
 */
export function Sketch({ width, height, shapes, className = '', seed = 7 }: { width: number; height: number; shapes: Shape[]; className?: string; seed?: number }) {
  const ref = useRef<SVGSVGElement>(null)
  const key = JSON.stringify(shapes)
  useEffect(() => {
    const svg = ref.current
    if (!svg) return
    svg.replaceChildren()
    const rc = rough.svg(svg, { options: { seed, roughness: 1.6, bowing: 1.2, strokeWidth: 2.5, stroke: '#d81f27' } })
    for (const s of JSON.parse(key) as Shape[]) {
      const node =
        s.kind === 'ellipse' ? rc.ellipse(s.x, s.y, s.w, s.h, s.o) : s.kind === 'line' ? rc.line(s.x1, s.y1, s.x2, s.y2, s.o) : s.kind === 'rect' ? rc.rectangle(s.x, s.y, s.w, s.h, s.o) : rc.path(s.d, s.o)
      svg.appendChild(node)
    }
  }, [key, seed])
  return <svg ref={ref} viewBox={`0 0 ${width} ${height}`} className={`pointer-events-none ${className}`} aria-hidden />
}
