import { useEffect, useRef, useState } from 'react'
import type { GameProps } from '../data/games'
import { Hud, Overlay, useHeldKeys } from './kit'
import { tone, sfx } from '../lib/sound'

const PADS = [
  { color: '#e8202a', lit: '#ff8a8f', freq: 329.6, key: 'q', label: 'Red' },
  { color: '#ffc21a', lit: '#fff1a8', freq: 392.0, key: 'w', label: 'Yellow' },
  { color: '#2a7be4', lit: '#9cc8ff', freq: 261.6, key: 'a', label: 'Blue' },
  { color: '#3ccf8e', lit: '#b6f5d6', freq: 523.3, key: 's', label: 'Green' },
]

export default function SimonZap({ onFinish, best }: GameProps) {
  const [phase, setPhase] = useState<'ready' | 'show' | 'input' | 'over'>('ready')
  const [seq, setSeq] = useState<number[]>([])
  const [step, setStep] = useState(0)
  const [lit, setLit] = useState<number | null>(null)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const flash = (i: number, ms = 320) => {
    setLit(i)
    tone(PADS[i].freq, ms / 1000, 'triangle', undefined, 1.4)
    timers.current.push(window.setTimeout(() => setLit(null), ms))
  }

  const playSeq = (s: number[]) => {
    setPhase('show')
    const gap = Math.max(280, 620 - s.length * 25)
    s.forEach((p, k) => timers.current.push(window.setTimeout(() => flash(p, gap * 0.65), 600 + k * gap)))
    timers.current.push(
      window.setTimeout(() => {
        setStep(0)
        setPhase('input')
      }, 600 + s.length * gap),
    )
  }

  const start = () => {
    const s = [Math.floor(Math.random() * 4)]
    setSeq(s)
    playSeq(s)
  }

  const press = (i: number) => {
    if (phase !== 'input') return
    if (seq[step] !== i) {
      tone(110, 0.5, 'sawtooth')
      setPhase('over')
      onFinish(seq.length - 1)
      return
    }
    flash(i, 220)
    if (step + 1 === seq.length) {
      const next = [...seq, Math.floor(Math.random() * 4)]
      setSeq(next)
      timers.current.push(window.setTimeout(() => (sfx.coin(), playSeq(next)), 450))
      setPhase('show')
    } else setStep(step + 1)
  }

  useHeldKeys((k) => {
    const i = PADS.findIndex((p) => p.key === k)
    if (i >= 0) press(i)
  })

  const round = Math.max(0, seq.length - (phase === 'over' ? 1 : 0))
  return (
    <div className="relative grid place-items-center bg-mint p-4 pt-14" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.3) 2px, transparent 2.2px)', backgroundSize: '18px 18px' }}>
      <Hud items={[['ROUND', round], ['BEST', best || '—']]} />
      <div className="relative aspect-square w-full max-w-[380px] rounded-full border-[6px] border-ink bg-ink p-2 shadow-[8px_8px_0_#111]">
        <div className="grid h-full w-full grid-cols-2 gap-2 overflow-hidden rounded-full">
          {PADS.map((p, i) => (
            <button
              key={i}
              aria-label={`${p.label} pad (${p.key.toUpperCase()})`}
              onPointerDown={() => press(i)}
              className="relative transition-[filter,background] duration-75"
              style={{ background: lit === i ? p.lit : p.color, filter: lit === i ? 'drop-shadow(0 0 18px #fff)' : 'none', cursor: phase === 'input' ? 'pointer' : 'default' }}
            >
              <span className="comic-label absolute text-2xl text-ink/40" style={{ [i < 2 ? 'top' : 'bottom']: '22%', [i % 2 ? 'right' : 'left']: '24%' }}>
                {p.key.toUpperCase()}
              </span>
            </button>
          ))}
        </div>
        <div className="absolute left-1/2 top-1/2 grid h-[36%] w-[36%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-[6px] border-ink bg-navy text-center">
          <span className="font-display text-xl leading-none text-gold md:text-2xl">{phase === 'show' ? 'WATCH!' : phase === 'input' ? 'YOUR TURN' : 'SIMON ZAP'}</span>
        </div>
      </div>
      {phase === 'ready' && (
        <Overlay title="Simon Zap" onAction={start}>
          Watch the pads light up, then repeat the pattern. It grows by one each round.
        </Overlay>
      )}
      {phase === 'over' && (
        <Overlay title="ZAPPED!" action="AGAIN" onAction={start} tone="red">
          You remembered {seq.length - 1} round{seq.length - 1 === 1 ? '' : 's'}.
        </Overlay>
      )}
    </div>
  )
}
