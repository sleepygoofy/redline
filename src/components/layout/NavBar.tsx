import { useState } from 'react'
import { NavLink, Link, useNavigate } from 'react-router-dom'
import { NAV } from './nav'
import { SiteLogo } from './SiteLogo'
import { Riff } from '../art/Riff'
import { sfx } from '../../lib/sound'
import { useProxy } from '../../store/proxy'
import { useSettings } from '../../store/settings'
import { useLibrary } from '../../store/library'

function ProxyDot() {
  const status = useProxy((s) => s.status)
  if (status === 'disconnected') return null
  const color = status === 'connected' ? '#3fdc5a' : status === 'checking' ? '#ffc21a' : '#ff3b3b'
  return <span className="ml-0.5 inline-block h-2 w-2 rounded-full border border-black/60" style={{ background: color }} title={`Proxy: ${status}`} />
}

const SEARCH_TARGETS = [
  ['games', 'Games', (q: string) => `/games?q=${encodeURIComponent(q)}`],
  ['movies', 'Movies', (q: string) => `/movies?q=${encodeURIComponent(q)}`],
  ['youtube', 'Videos', (q: string) => `/youtube?q=${encodeURIComponent(q)}`],
  ['web', 'The Web', (q: string) => `/browser?q=${encodeURIComponent(q)}`],
] as const

function HeaderSearch() {
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [where, setWhere] = useState<(typeof SEARCH_TARGETS)[number][0]>('games')
  return (
    <form
      role="search"
      className="flex items-center gap-1"
      onSubmit={(e) => {
        e.preventDefault()
        if (!q.trim()) return
        sfx.click()
        nav(SEARCH_TARGETS.find((t) => t[0] === where)![2](q.trim()))
      }}
    >
      <label htmlFor="site-q" className="sr-only">
        Search
      </label>
      <input id="site-q" className="field w-36 sm:w-48" placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} />
      <select className="field w-auto px-1" aria-label="Search in" value={where} onChange={(e) => setWhere(e.target.value as typeof where)}>
        {SEARCH_TARGETS.map(([id, label]) => (
          <option key={id} value={id}>
            {label}
          </option>
        ))}
      </select>
      <button type="submit" className="btn-arcade btn-gold btn-sm">
        Search
      </button>
    </form>
  )
}

export function SiteHeader() {
  const name = useSettings((s) => s.displayName)
  const favs = useLibrary((s) => s.favorites.length)
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  return (
    <header
      className="relative flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2"
      style={{
        background:
          'repeating-linear-gradient(115deg, rgba(0,0,0,.07) 0 2px, transparent 2px 9px), radial-gradient(ellipse 60% 120% at 15% 0%, rgba(255,255,255,.28), transparent 60%), linear-gradient(#e5262f, #a60e16)',
        borderBottom: '1px solid #4a0409',
      }}
    >
      <Link to="/" className="flex items-center gap-1.5" aria-label="REDLINE home" onClick={() => sfx.click()}>
        <Riff pose="head" mood="grin" className="riff-opt -my-1 h-14 w-14 shrink-0 drop-shadow-[1px_2px_0_rgba(0,0,0,.4)]" />
        <span className="block">
          <SiteLogo className="block h-[46px] w-auto" />
          <span className="-mt-0.5 block pl-2.5 text-[0.85rem] font-bold italic text-gold [text-shadow:1px_1px_0_#5a0408]">Run it. Play it. Enjoy it.</span>
        </span>
      </Link>
      <div className="ml-auto flex flex-col items-end gap-1">
        <HeaderSearch />
        <p className="text-[0.78rem] text-white/90 [text-shadow:0_1px_0_rgba(0,0,0,.4)]">
          <span className="hidden sm:inline">{today} · </span>Hi, <b>{name || 'Player 1'}</b>! ·{' '}
          <Link to="/games#favorites" className="underline hover:text-gold">
            My favorites ({favs})
          </Link>{' '}
          ·{' '}
          <Link to="/settings" className="underline hover:text-gold">
            Options
          </Link>
        </p>
      </div>
    </header>
  )
}

/** Tab bar. On small screens it scrolls sideways instead of collapsing into a menu. */
export function NavBar() {
  return (
    <nav className="gloss-navy sticky top-0 z-40 border-b border-black" aria-label="Main">
      <ul className="scroll-x flex items-end gap-0.5 px-2 pt-1.5" style={{ scrollbarWidth: 'none' }}>
        {NAV.map((item) => (
          <li key={item.to} className="shrink-0">
            <NavLink
              to={item.to}
              end={item.to === '/'}
              onClick={() => sfx.tab()}
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-t-[5px] border border-b-0 px-3 py-1 text-[0.92rem] font-bold ${
                  isActive
                    ? 'gloss-gold border-[#8a5a00] text-[#2b1d00] [text-shadow:0_1px_0_rgba(255,255,255,.5)]'
                    : 'border-transparent text-white [text-shadow:0_1px_0_#000] hover:border-white/20 hover:bg-white/10'
                }`
              }
            >
              <item.icon weight="fill" size={15} />
              {item.label}
              {item.to === '/proxy' && <ProxyDot />}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
