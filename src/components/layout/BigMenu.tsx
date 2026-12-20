import { useLayoutEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router-dom'
import { gsap } from 'gsap'
import { NAV } from './nav'
import { WorldMap } from './WorldMap'
import { ProxyDot } from './NavBar'
import { sfx } from '../../lib/sound'
import { useSettings, motionReduced } from '../../store/settings'

// the glowing map with the big stacked links on top. home hero + the MENU overlay both use it
export function BigMenu({ onPick, skipHome = true }: { onPick?: () => void; skipHome?: boolean }) {
  const [hot, setHot] = useState<[number, number] | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const reduced = motionReduced(useSettings((s) => s.motion))
  const items = skipHome ? NAV.filter((n) => n.to !== '/') : NAV

  useLayoutEffect(() => {
    if (reduced || !root.current) return
    const ctx = gsap.context(() => {
      gsap.from('.bigmenu li', { y: 24, opacity: 0, duration: 0.6, ease: 'power3.out', stagger: 0.07, delay: 0.15 })
      gsap.from('.worldmap', { opacity: 0, scale: 0.94, duration: 1.4, ease: 'power2.out' })
    }, root)
    return () => ctx.revert()
  }, [reduced])

  return (
    <div ref={root} className="relative mx-auto w-full max-w-[min(1000px,128vh)]">
      <WorldMap pin={hot} className="mx-auto w-full" />
      <nav aria-label="Sections" className="absolute inset-0 grid place-items-center">
        <ul className="bigmenu flex flex-col items-center gap-[clamp(0.6rem,2.2vw,1.6rem)] text-center">
          {items.map((n) => (
            <li key={n.to}>
              <NavLink
                to={n.to}
                end={n.to === '/'}
                onMouseEnter={() => setHot(n.pin ?? null)}
                onFocus={() => setHot(n.pin ?? null)}
                onMouseLeave={() => setHot(null)}
                onBlur={() => setHot(null)}
                onClick={() => (sfx.tab(), onPick?.())}
              >
                {n.label}
                {n.to === '/proxy' && <ProxyDot />}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
