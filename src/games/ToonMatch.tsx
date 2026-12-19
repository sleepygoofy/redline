import { useEffect, useState } from 'react'
import { ConfettiIcon, FireIcon, GhostIcon, HeartIcon, JoystickIcon, LightningIcon, PlanetIcon, PopcornIcon, RocketIcon, StarIcon, TelevisionIcon, TrophyIcon, type Icon } from '../components/art/icons'
import type { GameProps } from '../data/games'
import { Hud, Overlay } from './kit'
import { shuffle } from '../lib/util'
import { sfx } from '../lib/sound'

const FACES: Array<[Icon, string]> = [
  [RocketIcon, '#e8202a'],
  [GhostIcon, '#8b5cf6'],
  [PlanetIcon, '#2a7be4'],
  [StarIcon, '#ffc21a'],
  [HeartIcon, '#ff7eb6'],
  [LightningIcon, '#ff9f43'],
  [PopcornIcon, '#e8202a'],
  [FireIcon, '#ff5a1f'],
  [TrophyIcon, '#e09a00'],
  [JoystickIcon, '#14204a'],
  [ConfettiIcon, '#3ccf8e'],
  [TelevisionIcon, '#1656ad'],
]

interface Card {
  key: number
  face: number
}

const deal = (): Card[] => shuffle(FACES.flatMap((_, i) => [i, i])).map((face, key) => ({ key, face }))

export default function ToonMatch({ onFinish, best }: GameProps) {
  const [cards, setCards] = useState<Card[]>(deal)
  const [open, setOpen] = useState<number[]>([])
  const [matched, setMatched] = useState<Set<number>>(new Set())
  const [moves, setMoves] = useState(0)
  const [started, setStarted] = useState<number | null>(null)
  const [now, setNow] = useState(Date.now())
  const [done, setDone] = useState<number | null>(null)

  useEffect(() => {
    if (!started || done !== null) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [started, done])

  const secs = started ? Math.floor(((done !== null ? started + done * 1000 : now) - started) / 1000) : 0

  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || matched.has(cards[i].face) || done !== null) return
    if (!started) setStarted(Date.now())
    sfx.click()
    const next = [...open, i]
    setOpen(next)
    if (next.length === 2) {
      setMoves((m) => m + 1)
      const [a, b] = next
      if (cards[a].face === cards[b].face) {
        const m = new Set(matched).add(cards[a].face)
        setTimeout(() => {
          setMatched(m)
          setOpen([])
          sfx.coin()
          if (m.size === FACES.length) {
            const elapsed = Math.floor((Date.now() - (started ?? Date.now())) / 1000)
            const score = Math.max(50, 1500 - (moves + 1) * 15 - elapsed * 3)
            setDone(elapsed)
            sfx.win()
            onFinish(score)
          }
        }, 350)
      } else setTimeout(() => (setOpen([]), sfx.hit()), 800)
    }
  }

  const restart = () => {
    setCards(deal())
    setOpen([])
    setMatched(new Set())
    setMoves(0)
    setStarted(null)
    setDone(null)
  }

  const finalScore = done !== null ? Math.max(50, 1500 - moves * 15 - done * 3) : 0

  return (
    <div className="relative bg-pink p-3 pt-12 md:p-5 md:pt-14" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.35) 2px, transparent 2.2px)', backgroundSize: '18px 18px' }}>
      <Hud items={[['MOVES', moves], ['TIME', `${secs}s`], ['BEST', best || '—']]} />
      <div className="mx-auto grid max-w-3xl grid-cols-4 gap-2 sm:grid-cols-6 md:gap-3" style={{ perspective: 800 }}>
        {cards.map((c, i) => {
          const up = open.includes(i) || matched.has(c.face)
          const [FaceIcon, color] = FACES[c.face]
          return (
            <button
              key={c.key}
              onClick={() => flip(i)}
              aria-label={up ? 'Card face up' : 'Hidden card'}
              className="relative aspect-[3/4] transition-transform duration-300 [transform-style:preserve-3d]"
              style={{ transform: up ? 'rotateY(180deg)' : 'none' }}
            >
              <span className="absolute inset-0 grid place-items-center rounded-xl border-4 border-ink bg-blue shadow-[3px_3px_0_#111] [backface-visibility:hidden]">
                <span className="font-display text-3xl text-cream md:text-4xl" style={{ textShadow: '2px 2px 0 #111' }}>
                  ?
                </span>
              </span>
              <span
                className={`absolute inset-0 grid place-items-center rounded-xl border-4 border-ink shadow-[3px_3px_0_#111] [backface-visibility:hidden] [transform:rotateY(180deg)] ${matched.has(c.face) ? 'bg-gold' : 'bg-cream'}`}
              >
                <FaceIcon weight="fill" color={color} className="h-3/5 w-3/5" />
              </span>
            </button>
          )
        })}
      </div>
      {done !== null && (
        <Overlay title="ALL MATCHED!" action="PLAY AGAIN" onAction={restart}>
          {moves} moves in {done}s. Score: {finalScore}
        </Overlay>
      )}
    </div>
  )
}
