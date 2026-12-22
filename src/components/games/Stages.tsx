import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowSquareOutIcon } from '../art/icons'
import type { EmbedGame, OriginalGame } from '../../data/games'
import { useLibrary } from '../../store/library'
import { Loader } from '../ui/Loader'
import { ErrorBoundary } from '../layout/ErrorBoundary'
import { Spin } from '../art/Spin'
import { sfx } from '../../lib/sound'
import { celebrate } from '../../lib/confetti'

// the two kinds of game screen. used by the game page and the pop-up player
export function OriginalStage({ game, runKey }: { game: OriginalGame; runKey: number }) {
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

/** src: set it to load the game from somewhere else (the proxy). onProxy: offer that when it's slow */
export function EmbedStage({ game, runKey, src, onProxy }: { game: EmbedGame; runKey: number; src?: string; onProxy?: () => void }) {
  const [state, setState] = useState<'loading' | 'slow' | 'ready'>('loading')
  const frameRef = useRef<HTMLIFrameElement>(null)
  const hosted = game.provider === 'Self-hosted'
  useEffect(() => {
    setState('loading')
    const t = setTimeout(() => setState((s) => (s === 'loading' ? 'slow' : s)), 15000)
    return () => clearTimeout(t)
  }, [game.id, runKey, src])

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
        key={`${runKey}-${src ?? ''}`}
        ref={frameRef}
        name={frameName}
        src={src ?? game.embed}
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
              <Spin pose="head" mood="sad" className="riff-opt mx-auto h-16 w-16" />
              <p className="mt-1 font-bold">This game is taking a while to load…</p>
              <p className="mt-1 text-[0.88rem] text-[#555]">The game server may be slow, or your network may block it. Keep waiting, or open it directly.</p>
              {onProxy && !src && (
                <button className="btn-arcade btn-gold btn-sm mr-2 mt-2" onClick={onProxy}>
                  Load it through the proxy
                </button>
              )}
              <a className="btn-arcade btn-cream btn-sm mt-2" href={game.embed} target="_blank" rel="noreferrer">
                <ArrowSquareOutIcon weight="bold" /> Open in a new tab
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
