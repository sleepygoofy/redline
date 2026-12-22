import { memo, useState } from 'react'
import { squareThumb, type GameInfo } from '../../data/games'
import type { SiteTile } from '../../data/sites'
import { GameArt } from '../art/GameArt'

// one square on the wall. falls back to the 4:3 art (cropped) if the square one is missing
export const GameTile = memo(function GameTile({ game, onPlay }: { game: GameInfo; onPlay: (g: GameInfo) => void }) {
  const sq = squareThumb(game)
  const [bad, setBad] = useState(false)
  return (
    <a href={`/games/${game.id}`} className="wall-tile" title={game.title} aria-label={`Play ${game.title}`} onClick={(e) => (e.preventDefault(), onPlay(game))}>
      {sq && !bad ? <img src={sq} alt="" loading="lazy" decoding="async" onError={() => setBad(true)} /> : <GameArt game={game} className="h-full w-full" />}
      <span className="wall-tile__name">{game.title}</span>
    </a>
  )
})

// site tiles are lettering, not logos
export function SiteTileBtn({ site, onOpen }: { site: SiteTile; onOpen: (s: SiteTile) => void }) {
  return (
    <button className="wall-tile wall-tile--site" style={{ background: site.bg, color: site.fg }} title={`${site.name} (through the proxy)`} onClick={() => onOpen(site)}>
      <span className="wall-site-word">{site.name}</span>
      <span className="wall-tile__name">{site.name} · proxy</span>
    </button>
  )
}
