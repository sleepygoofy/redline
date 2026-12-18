import { useState } from 'react'
import type { GameInfo } from '../../data/games'
import { GameThumb } from './GameThumb'

/** Cover art for any game: REDLINE Originals use hand-drawn SVG scenes, embedded games use their official artwork. */
export function GameArt({ game, className = '' }: { game: GameInfo; className?: string }) {
  const [broken, setBroken] = useState(false)
  if (game.kind === 'original') return <GameThumb id={game.id} className={className} />
  if (broken)
    return (
      <div className={`grid place-items-center bg-navy p-3 text-center ${className}`}>
        <span className="font-display text-2xl text-gold">{game.title}</span>
      </div>
    )
  return <img src={game.thumb} alt="" loading="lazy" decoding="async" onError={() => setBroken(true)} className={`object-cover ${className}`} />
}
