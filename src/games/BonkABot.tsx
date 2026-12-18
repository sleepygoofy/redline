import { useEffect, useRef, useState } from 'react'
import type { GameProps } from '../data/games'
import { Hud, Overlay, useHeldKeys } from './kit'
import { sfx } from '../lib/sound'

const ROUND = 30
type Kind = 'bot' | 'gold' | 'kitten'
interface Pop {
  kind: Kind
  until: number
  bonked: boolean
}
const KEY_TO_HOLE: Record<string, number> = { '7': 0, '8': 1, '9': 2, '4': 3, '5': 4, '6': 5, '1': 6, '2': 7, '3': 8 }

function Critter({ kind, bonked }: { kind: Kind; bonked: boolean }) {
  if (kind === 'kitten')
    return (
      <svg viewBox="0 0 100 100" className="h-full w-full">
        <path d="M20 40 28 10 44 30h12l16-20 8 30c6 30-10 50-30 50S14 70 20 40z" fill="#ffb347" stroke="#111" strokeWidth="5" strokeLinejoin="round" />
        <circle cx="38" cy="50" r="6" fill="#111" />
        <circle cx="62" cy="50" r="6" fill="#111" />
        <path d="M44 64q6 6 12 0" fill="none" stroke="#111" strokeWidth="4" strokeLinecap="round" />
        <path d="M10 58h18M72 58h18" stroke="#111" strokeWidth="3" />
      </svg>
    )
  const body = kind === 'gold' ? '#ffc21a' : '#c0c7d8'
  return (
    <svg viewBox="0 0 100 100" className="h-full w-full">
      <path d="M50 18V4" stroke="#111" strokeWidth="5" />
      <circle cx="50" cy="6" r="6" fill="#e8202a" stroke="#111" strokeWidth="4" />
      <rect x="18" y="18" width="64" height="76" rx="12" fill={body} stroke="#111" strokeWidth="5" />
      <rect x="28" y="32" width="44" height="22" rx="6" fill="#14204a" stroke="#111" strokeWidth="3" />
      {bonked ? (
        <g stroke="#ff7eb6" strokeWidth="5" strokeLinecap="round">
          <path d="M34 38l8 10M42 38l-8 10M58 38l8 10M66 38l-8 10" />
        </g>
      ) : (
        <g fill="#3ccf8e">
          <circle cx="40" cy="43" r="5" />
          <circle cx="60" cy="43" r="5" />
        </g>
      )}
      <path d="M36 72h28" stroke="#111" strokeWidth="5" strokeLinecap="round" />
      {kind === 'gold' && <text x="50" y="88" textAnchor="middle" fontFamily="Luckiest Guy" fontSize="14" fill="#111">x3</text>}
    </svg>
  )
}

export default function BonkABot({ onFinish, best }: GameProps) {
  const [phase, setPhase] = useState<'ready' | 'play' | 'over'>('ready')
  const [holes, setHoles] = useState<Array<Pop | null>>(Array(9).fill(null))
  const [score, setScore] = useState(0)
  const [left, setLeft] = useState(ROUND)
  const [flash, setFlash] = useState<number | null>(null)
  const scoreRef = useRef(0)

  useEffect(() => {
    if (phase !== 'play') return
    const started = Date.now()
    const tick = setInterval(() => {
      const now = Date.now()
      const remaining = Math.max(0, ROUND - Math.floor((now - started) / 1000))
      setLeft(remaining)
      if (remaining <= 0) {
        setPhase('over')
        setHoles(Array(9).fill(null))
        sfx.win()
        onFinish(scoreRef.current)
        return
      }
      const pace = 1 - (now - started) / (ROUND * 1000)
      setHoles((hs) => {
        const next = hs.map((h) => (h && h.until > now ? h : null))
        const free = next.map((h, i) => (h ? -1 : i)).filter((i) => i >= 0)
        if (free.length && Math.random() < 0.55) {
          const i = free[Math.floor(Math.random() * free.length)]
          const r = Math.random()
          next[i] = { kind: r < 0.12 ? 'kitten' : r < 0.22 ? 'gold' : 'bot', until: now + 500 + pace * 700, bonked: false }
        }
        return next
      })
    }, 160)
    return () => clearInterval(tick)
  }, [phase, onFinish])

  const bonk = (i: number) => {
    if (phase !== 'play') return
    const h = holes[i]
    setFlash(i)
    setTimeout(() => setFlash((f) => (f === i ? null : f)), 120)
    if (!h || h.bonked) return
    const pts = h.kind === 'gold' ? 3 : h.kind === 'kitten' ? -2 : 1
    scoreRef.current = Math.max(0, scoreRef.current + pts)
    setScore(scoreRef.current)
    h.kind === 'kitten' ? sfx.lose() : sfx.hit()
    setHoles((hs) => hs.map((x, j) => (j === i && x ? { ...x, bonked: true, until: Date.now() + 250 } : x)))
  }
  useHeldKeys((k) => KEY_TO_HOLE[k] !== undefined && bonk(KEY_TO_HOLE[k]))

  const start = () => {
    scoreRef.current = 0
    setScore(0)
    setLeft(ROUND)
    setHoles(Array(9).fill(null))
    setPhase('play')
  }

  return (
    <div className="relative bg-gold p-3 pt-12 md:p-6 md:pt-14" style={{ backgroundImage: 'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,.25) 0deg 10deg, transparent 10deg 20deg)' }}>
      <Hud items={[['BONKS', score], ['TIME', left], ['BEST', best || '—']]} />
      <div className="mx-auto grid max-w-xl cursor-crosshair grid-cols-3 gap-3 md:gap-5">
        {holes.map((h, i) => (
          <button key={i} onPointerDown={() => bonk(i)} aria-label={`Hole ${i + 1}${h ? `: ${h.kind}` : ''}`} className="relative aspect-square">
            <span className="absolute inset-x-[6%] bottom-[6%] h-[30%] rounded-[50%] border-4 border-ink bg-navy" />
            <span className="absolute inset-x-[16%] bottom-[16%] top-[4%] overflow-hidden">
              <span
                className="absolute inset-x-0 bottom-0 h-full transition-transform duration-150 ease-out"
                style={{ transform: h ? (h.bonked ? 'translateY(30%) scaleY(.8)' : 'translateY(0)') : 'translateY(105%)' }}
              >
                {h && <Critter kind={h.kind} bonked={h.bonked} />}
              </span>
            </span>
            <span className="absolute inset-x-[6%] bottom-[6%] h-[15%] rounded-b-[50%] border-4 border-t-0 border-ink bg-navy" />
            {flash === i && <span className="absolute left-1/2 top-1/4 -translate-x-1/2 font-comic text-3xl text-red" style={{ textShadow: '2px 2px 0 #111' }}>BONK!</span>}
          </button>
        ))}
      </div>
      {phase === 'ready' && (
        <Overlay title="Bonk-a-Bot" onAction={start}>
          Bonk robots (+1), gold bots (+3). Leave kittens alone (−2)! You have {ROUND} seconds.
        </Overlay>
      )}
      {phase === 'over' && (
        <Overlay title="TIME!" action="AGAIN" onAction={start}>
          You bonked {score} point{score === 1 ? '' : 's'} worth of robots.
        </Overlay>
      )}
    </div>
  )
}
