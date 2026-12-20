import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { NAV } from './nav'
import { SiteLogo } from './SiteLogo'
import { BigMenu } from './BigMenu'
import { ListIcon, MagnifyingGlassIcon, XIcon } from '../art/icons'
import { sfx } from '../../lib/sound'
import { useProxy } from '../../store/proxy'

export function ProxyDot() {
  const status = useProxy((s) => s.status)
  if (status === 'disconnected') return null
  const color = status === 'connected' ? '#4fc59b' : status === 'checking' ? '#d8b36a' : '#e0534f'
  return <span className="ml-1.5 inline-block h-2 w-2 -translate-y-1 rounded-full align-middle" style={{ background: color, boxShadow: `0 0 8px ${color}` }} title={`Proxy: ${status}`} />
}

const WHERE = [
  ['games', 'Games', (q: string) => `/games?q=${encodeURIComponent(q)}`],
  ['movies', 'Movies', (q: string) => `/movies?q=${encodeURIComponent(q)}`],
  ['youtube', 'Videos', (q: string) => `/youtube?q=${encodeURIComponent(q)}`],
  ['web', 'Web', (q: string) => `/browser?q=${encodeURIComponent(q)}`],
] as const

function Search({ onDone }: { onDone?: () => void }) {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [where, setWhere] = useState<(typeof WHERE)[number][0]>('games')
  return (
    <form
      role="search"
      className="flex w-full items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (!q.trim()) return
        sfx.click()
        nav(WHERE.find((t) => t[0] === where)![2](q.trim()))
        setQ('')
        onDone?.()
      }}
    >
      <label htmlFor="site-q" className="sr-only">
        Search
      </label>
      <input id="site-q" autoFocus className="field min-w-0 flex-1" placeholder="Search games, movies, videos, the web…" value={q} onChange={(e) => setQ(e.target.value)} />
      <select className="field w-auto" aria-label="Search in" value={where} onChange={(e) => setWhere(e.target.value as typeof where)}>
        {WHERE.map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      <button type="submit" className="btn-arcade btn-gold">
        Go
      </button>
    </form>
  )
}

// full screen menu, same map + stacked links as the home page
function MenuOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', k)
    document.body.style.overflow = 'hidden'
    return () => {
      removeEventListener('keydown', k)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-[rgba(4,7,7,.93)] backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <div className="wrap flex items-center justify-between py-4">
            <Link to="/" onClick={onClose} aria-label="Redline home">
              <SiteLogo className="h-14 w-auto" />
            </Link>
            <button className="round-btn" onClick={onClose} aria-label="Close menu">
              <XIcon weight="bold" />
            </button>
          </div>
          <div className="wrap max-w-2xl">
            <Search onDone={onClose} />
          </div>
          <div className="grid flex-1 place-items-center py-6">
            <BigMenu onPick={onClose} skipHome={false} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function TopBar() {
  const loc = useLocation()
  const home = loc.pathname === '/'
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => setMenu(false), [loc.pathname])
  useEffect(() => {
    const on = () => setScrolled(scrollY > 40)
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])

  // on home the hero has the big logo + menu, so the bar stays empty until you scroll past it
  const bare = home && !scrolled

  return (
    <header className={`sticky top-0 z-40 transition-[background,border-color] duration-300 ${bare ? 'border-b border-transparent' : 'border-b border-line bg-[rgba(5,8,8,.82)] backdrop-blur-md'}`}>
      <div className="wrap flex h-16 items-center gap-5">
        <Link to="/" aria-label="Redline home" onClick={() => sfx.click()} className={`shrink-0 transition-opacity duration-300 ${bare ? 'pointer-events-none opacity-0' : ''}`}>
          <SiteLogo className="h-[54px] w-auto" />
        </Link>
        <nav aria-label="Main" className={`hidden flex-1 justify-center lg:flex ${bare ? 'invisible' : ''}`}>
          <ul className="flex items-center gap-7">
            {NAV.filter((n) => n.to !== '/').map((n) => (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  onClick={() => sfx.tab()}
                  className={({ isActive }) =>
                    `font-display text-[1.05rem] font-extrabold uppercase tracking-[0.08em] transition-colors ${isActive ? 'text-bone [text-shadow:0_0_14px_rgba(var(--glow),.9)]' : 'text-stone hover:text-bone'}`
                  }
                >
                  {n.label}
                  {n.to === '/proxy' && <ProxyDot />}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2.5">
          <button className="round-btn !h-10 !w-10 !text-[1.05rem]" onClick={() => (sfx.click(), setMenu(true))} aria-label="Search">
            <MagnifyingGlassIcon weight="bold" />
          </button>
          <button className="flex h-10 items-center gap-2 rounded-full border border-[var(--inset-line)] px-4 font-display text-[1rem] font-extrabold uppercase tracking-[0.12em] text-bone hover:border-stone" onClick={() => (sfx.click(), setMenu(true))} aria-expanded={menu}>
            <ListIcon weight="bold" /> Menu
          </button>
        </div>
      </div>
      <MenuOverlay open={menu} onClose={() => setMenu(false)} />
    </header>
  )
}
