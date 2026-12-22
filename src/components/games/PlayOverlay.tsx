import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowsOutIcon, ArrowClockwiseIcon, ArrowSquareOutIcon, HeartIcon, ShieldCheckIcon, XIcon } from '../art/icons'
import type { GameInfo } from '../../data/games'
import type { SiteTile } from '../../data/sites'
import { useLibrary } from '../../store/library'
import { useProxy, useVerifiedProxy } from '../../store/proxy'
import { buildProxiedUrl } from '../../lib/proxy'
import { EmbedStage, OriginalStage } from './Stages'
import { Loader } from '../ui/Loader'
import { Spin } from '../art/Spin'
import { ReconnectButton } from '../ui/Reconnect'
import { sfx } from '../../lib/sound'

export type Playing = { kind: 'game'; game: GameInfo } | { kind: 'site'; site: SiteTile }

// site through the proxy. if the proxy isn't up we say so instead of showing a blank frame
function SiteStage({ site, runKey }: { site: SiteTile; runKey: number }) {
  const proxy = useVerifiedProxy()
  const status = useProxy((s) => s.status)
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(false), [site.id, runKey])

  if (!proxy)
    return (
      <div className="grid h-[60svh] place-items-center p-6 text-center">
        {status === 'checking' ? (
          <Loader label="Connecting" />
        ) : (
          <div className="max-w-sm">
            <Spin pose="head" mood="sad" className="riff-opt mx-auto h-16 w-16" />
            <p className="mt-2 font-bold">Couldn’t connect to load {site.name}.</p>
            <p className="mt-1 text-[0.88rem] text-muted">The connection server may be waking up. Give it a few seconds.</p>
            <ReconnectButton className="btn-arcade btn-gold btn-sm mt-3" />
          </div>
        )}
      </div>
    )

  return (
    <div className="relative h-[min(80svh,900px)]">
      <iframe
        key={runKey}
        src={buildProxiedUrl(proxy, site.url)}
        title={site.name}
        className="absolute inset-0 h-full w-full border-0 bg-white"
        allow="autoplay; fullscreen; clipboard-write; encrypted-media; picture-in-picture"
        allowFullScreen
        onLoad={() => setReady(true)}
      />
      {!ready && (
        <div className="absolute inset-0 grid place-items-center bg-bg">
          <Loader label={`Opening ${site.name}`} />
        </div>
      )}
    </div>
  )
}

// can this computer reach the game's own server? a network that blocks it makes the fetch fail
async function reachable(url: string) {
  const ctrl = new AbortController()
  const t = setTimeout(() => ctrl.abort(), 6000)
  try {
    await fetch(url, { mode: 'no-cors', cache: 'no-store', signal: ctrl.signal })
    return true
  } catch {
    return false
  } finally {
    clearTimeout(t)
  }
}

export function PlayOverlay({ playing, onClose }: { playing: Playing; onClose: () => void }) {
  const [runKey, setRunKey] = useState(0)
  const proxy = useVerifiedProxy()
  const [viaProxy, setViaProxy] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const recordPlay = useLibrary((s) => s.recordPlay)
  const remember = useLibrary((s) => s.rememberExternal)
  const toggleFav = useLibrary((s) => s.toggleFavorite)
  const game = playing.kind === 'game' ? playing.game : null
  const fav = useLibrary((s) => (game ? s.favorites.includes(game.id) : false))
  const title = game ? game.title : playing.kind === 'site' ? playing.site.name : ''

  // network games: if their server can't be reached, go through the proxy instead
  const net = game?.kind === 'embed' && game.provider !== 'Self-hosted' ? game : null
  useEffect(() => {
    setViaProxy(false)
    if (!net) return
    let live = true
    void reachable(net.embed).then((ok) => live && !ok && setViaProxy(true))
    return () => {
      live = false
    }
  }, [net])

  useEffect(() => {
    if (!game) return
    recordPlay(game.id)
    if (game.kind === 'embed' && game.id.startsWith('gd-')) remember(game)
  }, [game, recordPlay, remember])

  useEffect(() => {
    const old = document.title
    document.title = `${title} · Redline`
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && !document.fullscreenElement && onClose()
    window.addEventListener('keydown', esc)
    document.body.style.overflow = 'hidden'
    return () => {
      document.title = old
      window.removeEventListener('keydown', esc)
      document.body.style.overflow = ''
    }
  }, [title, onClose])

  const full = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void stage.current?.requestFullscreen?.().catch(() => undefined)
  }

  const tool = 'round-btn !h-9 !w-9'
  return createPortal(
    <div className="player-pop" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 cursor-default" aria-label="Close" tabIndex={-1} onClick={onClose} />
      <div className="player-pop__box">
        <div className="flex items-center gap-2 px-3 py-2">
          <h2 className="min-w-0 flex-1 truncate font-display text-[1.3rem] uppercase tracking-wide">{title}</h2>
          {game && (
            <button className={tool} aria-pressed={fav} aria-label={fav ? 'Remove from favorites' : 'Add to favorites'} title="Favorite" onClick={() => (toggleFav(game.id), sfx.pop())}>
              <HeartIcon weight={fav ? 'fill' : 'regular'} className={fav ? 'text-red' : ''} />
            </button>
          )}
          {net && proxy && (
            <button className={`${tool} ${viaProxy ? '!bg-teal !text-ink' : ''}`} aria-pressed={viaProxy} aria-label="Load through the proxy" title={viaProxy ? 'Loading through the proxy (click to load directly)' : 'Not loading? Load it through the proxy'} onClick={() => (setViaProxy((v) => !v), sfx.click())}>
              <ShieldCheckIcon weight="bold" />
            </button>
          )}
          <button className={tool} aria-label="Restart" title="Restart" onClick={() => (setRunKey((k) => k + 1), sfx.click())}>
            <ArrowClockwiseIcon weight="bold" />
          </button>
          <button className={tool} aria-label="Fullscreen" title="Fullscreen" onClick={full}>
            <ArrowsOutIcon weight="bold" />
          </button>
          {game ? (
            <Link className={tool} to={`/games/${game.id}`} aria-label="Open the game page" title="Game page (controls, more info)">
              <ArrowSquareOutIcon weight="bold" />
            </Link>
          ) : (
            playing.kind === 'site' && (
              <Link className={tool} to={`/browser?q=${encodeURIComponent(playing.site.url)}`} aria-label="Open in the Redline browser" title="Open in the Redline browser">
                <ArrowSquareOutIcon weight="bold" />
              </Link>
            )
          )}
          <button className={tool} aria-label="Close" title="Close (Esc)" onClick={onClose}>
            <XIcon weight="bold" />
          </button>
        </div>
        <div ref={stage} className="player-pop__stage">
          {game?.kind === 'original' && <OriginalStage game={game} runKey={runKey} />}
          {game?.kind === 'embed' && <EmbedStage game={game} runKey={runKey} src={net && viaProxy && proxy ? buildProxiedUrl(proxy, net.embed) : undefined} onProxy={net && proxy ? () => setViaProxy(true) : undefined} />}
          {playing.kind === 'site' && <SiteStage site={playing.site} runKey={runKey} />}
        </div>
        {playing.kind === 'site' && playing.site.note && <p className="px-3 py-1.5 text-[0.8rem] text-muted">{playing.site.note}</p>}
      </div>
    </div>,
    document.body,
  )
}
