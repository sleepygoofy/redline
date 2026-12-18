import { Link } from 'react-router-dom'
import { NEWS } from '../../data/news'

export function Ticker() {
  const items = [...NEWS, ...NEWS]
  return (
    <div className="flex items-stretch border-b border-[#b88a00] bg-[#fff4c2] text-[0.85rem] text-[#3a2a00]" aria-label="Latest news">
      <span className="gloss-red flex shrink-0 items-center px-2 text-[0.78rem] font-bold uppercase text-white [text-shadow:0_1px_0_#000]">Latest news</span>
      <div className="relative min-w-0 flex-1 overflow-hidden py-0.5">
        <div className="ticker-track">
          {items.map((n, i) => (
            <span key={i} className="flex shrink-0 items-center gap-1.5 px-4" aria-hidden={i >= NEWS.length}>
              <span className="text-red">»</span>
              {n.link ? (
                <Link to={n.link} className="hover:underline" tabIndex={i >= NEWS.length ? -1 : undefined}>
                  {n.ticker}
                </Link>
              ) : (
                n.ticker
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
