import { Link } from 'react-router-dom'
import { NAV } from './nav'
import { useLibrary } from '../../store/library'

/** Odometer-style counter. Shows real data only: games played on this computer. */
function PlayCounter() {
  const total = useLibrary((s) => Object.values(s.plays).reduce((a, b) => a + b, 0))
  return (
    <span className="inline-flex items-center gap-1.5 text-[0.78rem]">
      Games you’ve played here:
      <span className="inline-flex border border-black bg-black px-0.5 py-0.5" aria-label={`${total} games played`}>
        {String(total)
          .padStart(6, '0')
          .split('')
          .map((d, i) => (
            <span key={i} className="pixel-16 mx-px bg-[#1a1a1a] px-0.5 text-[#3fdc5a]">
              {d}
            </span>
          ))}
      </span>
    </span>
  )
}

export function Footer() {
  return (
    <footer className="border-t border-[#999] text-center text-[0.85rem]">
      <div className="gloss-gray border-b border-[#aaa] px-3 py-1.5 text-[#333]">
        {NAV.map((n, i) => (
          <span key={n.to}>
            {i > 0 && <span className="mx-1.5 text-[#999]">|</span>}
            <Link to={n.to} className="hover:text-red hover:underline">
              {n.label}
            </Link>
          </span>
        ))}
      </div>
      <div className="space-y-1.5 px-3 py-3 text-muted">
        <PlayCounter />
        <p className="mx-auto max-w-2xl text-[0.78rem] leading-snug">
          REDLINE Originals are made here. Featured games are embedded from GameDistribution, which licenses them to other sites. Open-source games are hosted here under their own licenses, credited on each game’s page. All game names and artwork belong to their creators. Movies stream from the Internet Archive’s public-domain and openly licensed collections. Videos play through YouTube’s official embed.
        </p>
        <p className="text-[0.78rem]">
          © {new Date().getFullYear()} REDLINE · Your favorites, scores and settings stay on this computer · Best viewed at 1024×768 or higher
        </p>
      </div>
    </footer>
  )
}
