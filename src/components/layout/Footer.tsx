import { Link, useNavigate } from 'react-router-dom'
import { NAV } from './nav'
import { ClockCounterClockwiseIcon, GearSixIcon, HeartIcon, ShuffleIcon } from '../art/icons'
import { useLibrary } from '../../store/library'
import { GAMES } from '../../data/games'
import { sfx } from '../../lib/sound'

// round white buttons. these go places on this site (we don't have socials, so no fake ones)
export function RoundButtons({ className = '' }: { className?: string }) {
  const nav = useNavigate()
  return (
    <div className={`flex items-center justify-center gap-3.5 ${className}`}>
      <button
        className="round-btn"
        aria-label="Random game"
        title="Random game"
        onClick={() => {
          sfx.boing()
          nav(`/games/${GAMES[Math.floor(Math.random() * GAMES.length)].id}`)
        }}
      >
        <ShuffleIcon weight="bold" />
      </button>
      <Link to="/games#favorites" className="round-btn" aria-label="My favorites" title="My favorites">
        <HeartIcon weight="fill" />
      </Link>
      <Link to="/games#recent" className="round-btn" aria-label="Recently played" title="Recently played">
        <ClockCounterClockwiseIcon weight="bold" />
      </Link>
      <Link to="/settings" className="round-btn" aria-label="Settings" title="Settings">
        <GearSixIcon weight="fill" />
      </Link>
    </div>
  )
}

export function Footer() {
  const played = useLibrary((s) => Object.values(s.plays).reduce((a, b) => a + b, 0))
  return (
    <footer className="relative z-10 mt-16 border-t border-line bg-[rgba(4,7,7,.7)] py-10 text-center">
      <div className="wrap space-y-6">
        <RoundButtons />
        <nav aria-label="Footer">
          <ul className="flex flex-wrap justify-center gap-x-6 gap-y-2">
            {NAV.map((n) => (
              <li key={n.to}>
                <Link to={n.to} className="font-display text-[0.95rem] font-bold uppercase tracking-[0.12em] text-stone hover:text-bone">
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="mx-auto max-w-2xl text-[0.8rem] leading-relaxed text-muted">
          Redline Originals are made here. Featured games are embedded from GameDistribution, which licenses them to other sites. Open-source games are hosted here under their own licenses, credited on each game’s page. All game names and artwork belong to their creators. Movies stream from the Internet Archive’s public-domain and openly licensed collections. Videos play through YouTube’s official embed. Map data: Natural Earth.
        </p>
        <p className="font-display text-[0.85rem] font-bold uppercase tracking-[0.14em] text-muted">
          © {new Date().getFullYear()} Redline · {played} game{played === 1 ? '' : 's'} played on this computer · your stuff stays on your computer
        </p>
      </div>
    </footer>
  )
}
