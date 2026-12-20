import { useEffect, useState } from 'react'
import { geoMercator, geoPath } from 'd3-geo'
import { loadLand } from './land'

// the flat glowing map behind the menu.
// pin = [lon, lat] to ping, or null

const W = 1000
const H = 640
// mercator cut off top + bottom so greenland doesnt eat the page and antarctica is gone
const proj = geoMercator()
  .scale(150)
  .translate([W / 2, 462])
  .clipExtent([[0, 0], [W, H]])

export function WorldMap({ pin, className = '' }: { pin?: [number, number] | null; className?: string }) {
  const [d, setD] = useState('')
  useEffect(() => {
    let ok = true
    loadLand().then((land) => ok && setD(geoPath(proj)(land) ?? ''))
    return () => {
      ok = false
    }
  }, [])
  const p = pin ? proj(pin) : null

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`worldmap ${d ? 'is-in' : ''} ${pin ? 'is-hot' : ''} ${className}`} aria-hidden>
      <defs>
        <filter id="map-glow" x="-20%" y="-30%" width="140%" height="160%">
          <feGaussianBlur stdDeviation="22" />
        </filter>
      </defs>
      {/* glow = the same land blurred way out underneath */}
      <path d={d} className="worldmap-glow" filter="url(#map-glow)" />
      <path d={d} className="worldmap-land" />
      {p && (
        <g transform={`translate(${p[0]} ${p[1]})`} className="worldmap-pin">
          <circle r="16" className="ping" />
          <circle r="5" />
        </g>
      )}
    </svg>
  )
}
