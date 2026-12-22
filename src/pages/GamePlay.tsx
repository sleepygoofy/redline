import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowsOutIcon, ArrowClockwiseIcon, HeartIcon, TrophyIcon, InfoIcon, GameControllerIcon, KeyboardIcon, ListIcon } from '../components/art/icons'
import { GAMES, byPopularity, resolveGame } from '../data/games'
import { externalFromMd5 } from '../lib/catalog'
import { useLibrary } from '../store/library'
import { GameRow } from '../components/ui/GameCard'
import { Box, Columns, Crumbs } from '../components/ui/Box'
import { sfx } from '../lib/sound'
import NotFound from './NotFound'

import { EmbedStage, OriginalStage } from '../components/games/Stages'
import { useVerifiedProxy } from '../store/proxy'
import { buildProxiedUrl } from '../lib/proxy'

export default function GamePlay() {
  const { id = '' } = useParams()
  const external = useLibrary((s) => s.external)
  const game = resolveGame(id, external) ?? (id.startsWith('gd-') && /^gd-[0-9a-f]{32}$/.test(id) ? externalFromMd5(id.slice(3)) : undefined)
  const [runKey, setRunKey] = useState(0)
  const proxy = useVerifiedProxy()
  const [viaProxy, setViaProxy] = useState(false)
  const stageRef = useRef<HTMLDivElement>(null)
  const recordPlay = useLibrary((s) => s.recordPlay)
  const plays = useLibrary((s) => s.plays)
  const best = useLibrary((s) => s.highScores[id] ?? 0)
  const fav = useLibrary((s) => s.favorites.includes(id))
  const toggleFav = useLibrary((s) => s.toggleFavorite)
  const remember = useLibrary((s) => s.rememberExternal)
  const gameId = game?.id

  useEffect(() => {
    if (!gameId) return
    recordPlay(gameId)
    window.scrollTo({ top: 0 })
    document.title = `Play ${game?.title} — REDLINE`
    return () => {
      document.title = 'REDLINE — Run it. Play it. Enjoy it.'
    }
  }, [gameId, recordPlay, game?.title])

  if (!game) return <NotFound />

  const sameCat = GAMES.filter((g) => g.id !== game.id && g.category === game.category).slice(0, 6)
  const top = byPopularity(plays)
    .filter((g) => g.id !== game.id)
    .slice(0, 6)

  const fullscreen = () => {
    const el = stageRef.current
    if (!el) return
    if (document.fullscreenElement) void document.exitFullscreen()
    else void el.requestFullscreen?.().catch(() => undefined)
  }

  return (
    <>
      <Crumbs trail={[['Home', '/'], ['Games', '/games'], [game.category, `/games?cat=${game.category}`], [game.title]]} />
      <Columns
        rightWidth={210}
        right={
          <>
            {sameCat.length > 0 && (
              <Box title={`More ${game.category} Games`} icon={<ListIcon weight="bold" />} tone="navy" bodyClass="p-1">
                <ul className="rows">
                  {sameCat.map((g) => (
                    <GameRow key={g.id} game={g} />
                  ))}
                </ul>
              </Box>
            )}
            <Box title="Top Games" icon={<TrophyIcon weight="fill" />} tone="gold" bodyClass="p-1">
              <ol className="rows">
                {top.map((g, i) => (
                  <GameRow key={g.id} game={g} rank={i + 1} />
                ))}
              </ol>
            </Box>
          </>
        }
      >
        <Box
          title={game.title}
          h="h1"
          icon={<GameControllerIcon weight="fill" />}
          tone="red"
          action={<span className="text-[0.78rem] font-normal">{game.kind === 'original' ? 'REDLINE Original' : game.provider === 'Self-hosted' ? `${game.category} · hosted on REDLINE` : `${game.category} · via ${game.provider}`}</span>}
          bodyClass="p-2"
        >
          <div ref={stageRef} className="relative overflow-hidden border-2 border-[#333] bg-black fullscreen:grid fullscreen:place-items-center fullscreen:border-0">
            <div className="w-full fullscreen:max-w-[min(100vw,160vh)]">{game.kind === 'original' ? <OriginalStage game={game} runKey={runKey} /> : <EmbedStage game={game} runKey={runKey} src={viaProxy && proxy && game.provider !== 'Self-hosted' ? buildProxiedUrl(proxy, game.embed) : undefined} onProxy={proxy && game.provider !== 'Self-hosted' ? () => setViaProxy(true) : undefined} />}</div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 border border-line bg-alt p-1.5">
            <button className="btn-arcade btn-sm" onClick={() => (sfx.click(), setRunKey((k) => k + 1))}>
              <ArrowClockwiseIcon weight="bold" /> Restart
            </button>
            <button className="btn-arcade btn-blue btn-sm" onClick={fullscreen}>
              <ArrowsOutIcon weight="bold" /> Full screen
            </button>
            <button
              className="btn-arcade btn-cream btn-sm"
              aria-pressed={fav}
              onClick={() => {
                sfx.pop()
                toggleFav(game.id)
                if (game.kind === 'embed' && game.id.startsWith('gd-')) remember(game)
              }}
            >
              <HeartIcon weight={fav ? 'fill' : 'bold'} className={fav ? 'text-red' : ''} /> {fav ? 'In favorites' : 'Add to favorites'}
            </button>
            {game.kind === 'original' && (
              <span className="ml-auto flex items-center gap-1.5 text-[0.85rem] font-bold">
                <TrophyIcon weight="fill" className="text-gold-dark" /> Your best:
                <span className="pixel-16 bg-black px-1 py-0.5 text-[#3fdc5a]">{String(best).padStart(5, '0')}</span>
              </span>
            )}
          </div>
        </Box>

        <div className="grid gap-2.5 md:grid-cols-2">
          <Box title="About this game" icon={<InfoIcon weight="fill" />} tone="gray">
            <p className="font-bold">{game.tagline}</p>
            <p className="mt-1 text-[0.92rem]">{game.description}</p>
            {game.kind === 'embed' && game.provider === 'GameDistribution' && (
              <p className="mt-2 border-t border-dotted border-line pt-2 text-[0.8rem] text-muted">
                Published through GameDistribution, which licenses it for embedding. It may show short ads between rounds, and its scores stay inside the game.
              </p>
            )}
            {game.kind === 'embed' && game.credit && (
              <p className="mt-2 border-t border-dotted border-line pt-2 text-[0.8rem] text-muted">
                Made by {game.credit.author}, {game.credit.license} license. Hosted on REDLINE, no ads; progress saves on this computer.{' '}
                {game.credit.notes && <>{game.credit.notes} </>}
                <a className="link" href={game.credit.source} target="_blank" rel="noreferrer">
                  Source code
                </a>
                {game.credit.licenseFile && (
                  <>
                    {' · '}
                    <a className="link" href={game.credit.licenseFile} target="_blank" rel="noreferrer">
                      License
                    </a>
                    {' · '}
                    <a className="link" href={game.credit.licenseFile.replace(/LICENSE\.txt$/, 'REDLINE-NOTICE.txt')} target="_blank" rel="noreferrer">
                      What we changed
                    </a>
                  </>
                )}
              </p>
            )}
          </Box>
          <Box title="How to play" icon={<KeyboardIcon weight="fill" />} tone="gray">
            <ul className="list-inside list-[square] space-y-0.5 text-[0.92rem] marker:text-red">
              {game.controls.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <p className="mt-2 text-[0.8rem] text-muted">
              Game not responding to keys? Click on it once first. <Link to="/games" className="link">Back to all games</Link>
            </p>
          </Box>
        </div>
      </Columns>
    </>
  )
}
