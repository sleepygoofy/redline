import { Link } from 'react-router-dom'
import { NEWS } from '../../data/news'

export function Ticker() {
  const items = [...NEWS, ...NEWS]
  return (
    <div className="relative z-10 overflow-hidden border-b border-line bg-[rgba(4,7,7,.6)] py-1.5" aria-label="Latest news">
      <div className="ticker-track">
        {items.map((n, i) => (
          <span key={i} className="flex shrink-0 items-center gap-3 px-6 font-display text-[0.9rem] font-bold uppercase tracking-[0.12em] text-muted" aria-hidden={i >= NEWS.length}>
            <span className="h-1.5 w-1.5 rounded-full bg-teal" />
            {n.link ? (
              <Link to={n.link} className="hover:text-bone" tabIndex={i >= NEWS.length ? -1 : undefined}>
                {n.ticker}
              </Link>
            ) : (
              n.ticker
            )}
          </span>
        ))}
      </div>
    </div>
  )
}
