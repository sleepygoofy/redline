import { Link } from 'react-router-dom'
import { HeartIcon } from '@phosphor-icons/react'
import type { GameInfo } from '../../data/games'
import { useLibrary } from '../../store/library'
import { GameArt } from '../art/GameArt'
import { sfx } from '../../lib/sound'

export const CATEGORY_COLORS: Record<string, string> = {
  Racing: '#d81f27',
  Sports: '#3fae5a',
  Action: '#e0559a',
  Skill: '#2f9bd6',
  Adventure: '#b9772f',
  Puzzle: '#2f74c8',
  Arcade: '#e39c00',
  Brain: '#8a63d2',
  Classic: '#7a6a4a',
}

function useGameLink(game: GameInfo) {
  const remember = useLibrary((s) => s.rememberExternal)
  return () => {
    sfx.click()
    if (game.kind === 'embed' && game.id.startsWith('gd-')) remember(game)
  }
}

export function FavButton({ game, className = '' }: { game: GameInfo; className?: string }) {
  const fav = useLibrary((s) => s.favorites.includes(game.id))
  const toggle = useLibrary((s) => s.toggleFavorite)
  const remember = useLibrary((s) => s.rememberExternal)
  return (
    <button
      onClick={() => {
        toggle(game.id)
        if (game.kind === 'embed' && game.id.startsWith('gd-')) remember(game)
        sfx.pop()
      }}
      aria-pressed={fav}
      aria-label={fav ? `Remove ${game.title} from favorites` : `Add ${game.title} to favorites`}
      title={fav ? 'Remove from favorites' : 'Add to favorites'}
      className={`grid place-items-center hover:scale-110 ${className}`}
    >
      <HeartIcon weight={fav ? 'fill' : 'regular'} className={fav ? 'text-red' : 'text-muted'} size={14} />
    </button>
  )
}

/** Classic portal tile: framed 4:3 thumbnail, bold title link, category underneath. */
export function GameCard({ game, size = 'md', badge }: { game: GameInfo; size?: 'sm' | 'md'; badge?: string }) {
  const onOpen = useGameLink(game)
  const best = useLibrary((s) => s.highScores[game.id])
  const to = `/games/${game.id}`
  return (
    <div className="tile min-w-0">
      <Link to={to} onClick={onOpen} className="thumb relative" aria-label={`Play ${game.title}`}>
        <span className="relative block aspect-[4/3] overflow-hidden bg-navy">
          <GameArt game={game} className="h-full w-full" />
        </span>
        {badge && <span className="badge absolute left-1 top-1 bg-red text-white">{badge}</span>}
        {game.kind === 'original' && !badge && <span className="badge absolute bottom-1 left-1 bg-gold text-[#2b1d00]">Original</span>}
      </Link>
      <div className="mt-1 flex items-start gap-1">
        <Link to={to} onClick={onOpen} className={`link min-w-0 flex-1 font-bold leading-tight ${size === 'sm' ? 'truncate text-[0.85rem]' : 'line-clamp-2 text-[0.92rem]'}`}>
          {game.title}
        </Link>
        <FavButton game={game} className="mt-px h-4 w-4 shrink-0" />
      </div>
      <p className="truncate text-[0.78rem] text-muted">
        <span style={{ color: CATEGORY_COLORS[game.category] }}>■</span> {game.category}
        {best != null && <> · Best {best}</>}
      </p>
      {size === 'md' && <p className="line-clamp-2 text-[0.78rem] leading-snug text-muted">{game.tagline}</p>}
    </div>
  )
}

/** One line in a "Top games" / "Favorites" style list. */
export function GameRow({ game, rank }: { game: GameInfo; rank?: number }) {
  const onOpen = useGameLink(game)
  return (
    <li className="flex items-center gap-1.5 px-1 py-1">
      {rank != null && <span className={`w-4 shrink-0 text-right text-[0.85rem] font-bold ${rank <= 3 ? 'text-red' : 'text-muted'}`}>{rank}.</span>}
      <Link to={`/games/${game.id}`} onClick={onOpen} className="block h-[30px] w-10 shrink-0 overflow-hidden border border-[#999] bg-navy" tabIndex={-1} aria-hidden>
        <GameArt game={game} className="h-full w-full" />
      </Link>
      <span className="min-w-0 flex-1 leading-tight">
        <Link to={`/games/${game.id}`} onClick={onOpen} className="link block truncate text-[0.85rem] font-bold">
          {game.title}
        </Link>
        <span className="block truncate text-[0.75rem] text-muted">{game.category}</span>
      </span>
    </li>
  )
}

/** Responsive grid of tiles. */
export function GameGrid({ games, size, badge, min = 112 }: { games: GameInfo[]; size?: 'sm' | 'md'; badge?: (g: GameInfo, i: number) => string | undefined; min?: number }) {
  return (
    <div className="grid gap-x-2.5 gap-y-3" style={{ gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))` }}>
      {games.map((g, i) => (
        <GameCard key={g.id} game={g} size={size} badge={badge?.(g, i)} />
      ))}
    </div>
  )
}
