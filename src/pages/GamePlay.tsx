import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowsOutIcon, ArrowClockwiseIcon, ArrowSquareOutIcon, HeartIcon, TrophyIcon, InfoIcon, GameControllerIcon, KeyboardIcon, ListIcon } from '../components/art/icons'
import { GAMES, byPopularity, resolveGame, type EmbedGame, type OriginalGame } from '../data/games'
import { externalFromMd5 } from '../lib/catalog'
import { useLibrary } from '../store/library'
import { Loader } from '../components/ui/Loader'
import { ErrorBoundary } from '../components/layout/ErrorBoundary'
import { GameRow } from '../components/ui/GameCard'
import { Box, Columns, Crumbs } from '../components/ui/Box'
import { Riff } from '../components/art/Riff'
import { sfx } from '../lib/sound'
import { celebrate } from '../lib/confetti'
import NotFound from './NotFound'

function OriginalStage({ game, runKey }: { game: OriginalGame; runKey: number }) {
  const [toast, setToast] = useState<{ score: number; record: boolean } | null>(null)
  const submitScore = useLibrary((s) => s.submitScore)
  const best = useLibrary((s) => s.highScores[game.id] ?? 0)
  const toastRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(t)
  }, [toast])

  const onFinish = useCallback(
    (score: number) => {
      const record = score > 0 && submitScore(game.id, score)
      if (record) {
        sfx.win()
        requestAnimationFrame(() => void celebrate(toastRef.current))
      }
      setToast({ score, record })
    },
    [game.id, submitScore],
  )

  const Game = game.component
  return (
    <>
      <ErrorBoundary resetKey={`${game.id}-${runKey}`} title="This game crashed!">
        <Suspense fallback={<Loader label={`Loading ${game.title}`} className="aspect-[16/10] bg-[#f4f4f4] text-[#222]" />}>
          <Game key={runKey} best={best} onFinish={onFinish} />
        </Suspense>
      </ErrorBoundary>
      <AnimatePresence>
        {toast && (
          <motion.div
            ref={toastRef}
            className="pointer-events-none absolute left-1/2 top-2 z-20 -translate-x-1/2 border border-[#8a5a00] px-3 py-1.5 text-[#2b1d00] shadow-[2px_2px_0_rgba(0,0,0,.4)] gloss-gold"
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            role="status"
          >
            <span className="font-display text-[1.15rem]">{toast.record ? `NEW HIGH SCORE: ${toast.score}!` : `${game.scoreLabel}: ${toast.score}`}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

/** Where a self-hosted game's progress is kept (see public/hosted/_shared/save-bridge.js). */
const saveKey = (id: string) => `redline.save.${id}`
const MAX_SAVE = 4_000_000

function EmbedStage({ game, runKey }: { game: EmbedGame; runKey: number }) {
  const [state, setState] = useState<'loading' | 'slow' | 'ready'>('loading')
  const frameRef = useRef<HTMLIFrameElement>(null)
  const hosted = game.provider === 'Self-hosted'
  useEffect(() => {
    setState('loading')
    const t = setTimeout(() => setState((s) => (s === 'loading' ? 'slow' : s)), 15000)
    return () => clearTimeout(t)
  }, [game.id, runKey])

  // Self-hosted games can't touch REDLINE's storage. Their save bridge receives the saved data through
  // the frame's name and posts changes back here; only messages from this exact frame are accepted.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const frameName = useMemo(() => (hosted ? `redline-save:${localStorage.getItem(saveKey(game.id)) ?? '{}'}` : undefined), [hosted, game.id, runKey])
  useEffect(() => {
    if (!hosted) return
    const onMsg = (e: MessageEvent) => {
      if (e.source !== frameRef.current?.contentWindow) return
      const d = e.data as { source?: string; data?: unknown }
      if (d?.source !== 'redline-save' || !d.data || typeof d.data !== 'object') return
      const json = JSON.stringify(d.data)
      if (json.length > MAX_SAVE) return
      try {
        localStorage.setItem(saveKey(game.id), json)
      } catch {
        /* storage full: the game keeps running, it just can't save */
      }
    }
    window.addEventListener('message', onMsg)
    return () => window.removeEventListener('message', onMsg)
  }, [hosted, game.id])

  const ratio = Math.min(Math.max(game.ratio, 0.5), 2)
  const portrait = ratio < 1
  return (
    <div className="relative mx-auto w-full bg-black" style={{ aspectRatio: portrait ? '16 / 10' : String(ratio) }}>
      <iframe
        key={runKey}
        ref={frameRef}
        name={frameName}
        src={game.embed}
        title={game.title}
        className={`absolute inset-0 h-full border-0 ${portrait ? 'left-1/2 -translate-x-1/2' : 'w-full'}`}
        style={portrait ? { aspectRatio: String(ratio), width: 'auto' } : undefined}
        allow="autoplay; fullscreen; gamepad; clipboard-write"
        allowFullScreen
        // Self-hosted games run in an opaque origin (no access to REDLINE's storage or page).
        // Network games keep their own origin but can never navigate or take over the REDLINE tab.
        sandbox={game.provider === 'Self-hosted' ? 'allow-scripts allow-pointer-lock' : 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-pointer-lock allow-orientation-lock'}
        onLoad={() => setState('ready')}
      />
      {state !== 'ready' && (
        <div className="absolute inset-0 grid place-items-center bg-[#f4f4f4] text-[#222]">
          {state === 'loading' ? (
            <Loader label={`Loading ${game.title}`} />
          ) : (
            <div className="max-w-sm p-4 text-center">
              <Riff pose="head" mood="sad" className="riff-opt mx-auto h-16 w-16" />
              <p className="mt-1 font-bold">This game is taking a while to load…</p>
              <p className="mt-1 text-[0.88rem] text-[#555]">The game server may be slow, or your network may block it. Keep waiting, or open it directly.</p>
              <a className="btn-arcade btn-gold btn-sm mt-2" href={game.embed} target="_blank" rel="noreferrer">
                <ArrowSquareOutIcon weight="bold" /> Open in a new tab
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function GamePlay() {
  const { id = '' } = useParams()
  const external = useLibrary((s) => s.external)
  const game = resolveGame(id, external) ?? (id.startsWith('gd-') && /^gd-[0-9a-f]{32}$/.test(id) ? externalFromMd5(id.slice(3)) : undefined)
  const [runKey, setRunKey] = useState(0)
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
            <div className="w-full fullscreen:max-w-[min(100vw,160vh)]">{game.kind === 'original' ? <OriginalStage game={game} runKey={runKey} /> : <EmbedStage game={game} runKey={runKey} />}</div>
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
