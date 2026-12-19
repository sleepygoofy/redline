import { useEffect, useRef, useState } from 'react'
import { FlagIcon } from '../components/art/icons'
import type { GameProps } from '../data/games'
import { Hud, Overlay } from './kit'
import { sfx } from '../lib/sound'

const COLS = 12
const ROWS = 8
const BOMBS = 15
const NUM_COLORS = ['', '#2a7be4', '#1f8a4c', '#e8202a', '#14204a', '#b3121b', '#0e7c86', '#111', '#555']

interface Cell {
  bomb: boolean
  open: boolean
  flag: boolean
  n: number
}

const empty = (): Cell[] => Array.from({ length: COLS * ROWS }, () => ({ bomb: false, open: false, flag: false, n: 0 }))
const neighbors = (i: number) => {
  const r = Math.floor(i / COLS)
  const c = i % COLS
  const out: number[] = []
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue
      const rr = r + dr
      const cc = c + dc
      if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) out.push(rr * COLS + cc)
    }
  return out
}

function plant(cells: Cell[], safe: number): Cell[] {
  const next = cells.map((c) => ({ ...c }))
  const forbidden = new Set([safe, ...neighbors(safe)])
  let placed = 0
  while (placed < BOMBS) {
    const i = Math.floor(Math.random() * next.length)
    if (next[i].bomb || forbidden.has(i)) continue
    next[i].bomb = true
    placed++
  }
  next.forEach((c, i) => (c.n = neighbors(i).filter((j) => next[j].bomb).length))
  return next
}

export default function KaboomField({ onFinish, best }: GameProps) {
  const [cells, setCells] = useState<Cell[]>(empty)
  const [planted, setPlanted] = useState(false)
  const [state, setState] = useState<'play' | 'won' | 'lost'>('play')
  const [flagMode, setFlagMode] = useState(false)
  const [start, setStart] = useState<number | null>(null)
  const [secs, setSecs] = useState(0)
  const finished = useRef(false)

  useEffect(() => {
    if (!start || state !== 'play') return
    const t = setInterval(() => setSecs(Math.floor((Date.now() - start) / 1000)), 500)
    return () => clearInterval(t)
  }, [start, state])

  const dig = (i: number) => {
    if (state !== 'play') return
    let board = cells
    if (!planted) {
      board = plant(cells, i)
      setPlanted(true)
      setStart(Date.now())
    }
    if (board[i].flag || board[i].open) return
    const next = board.map((c) => ({ ...c }))
    if (next[i].bomb) {
      next.forEach((c) => c.bomb && (c.open = true))
      setCells(next)
      setState('lost')
      sfx.boom()
      return
    }
    const stack = [i]
    while (stack.length) {
      const j = stack.pop()!
      if (next[j].open || next[j].flag) continue
      next[j].open = true
      if (next[j].n === 0) stack.push(...neighbors(j))
    }
    setCells(next)
    sfx.pop()
    if (next.every((c) => c.bomb || c.open) && !finished.current) {
      finished.current = true
      const elapsed = Math.floor((Date.now() - (start ?? Date.now())) / 1000)
      setSecs(elapsed)
      setState('won')
      sfx.win()
      onFinish(Math.max(100, 2000 - elapsed * 10))
    }
  }

  const flag = (i: number) => {
    if (state !== 'play' || cells[i].open) return
    setCells((cs) => cs.map((c, j) => (j === i ? { ...c, flag: !c.flag } : c)))
    sfx.click()
  }

  const restart = () => {
    setCells(empty())
    setPlanted(false)
    setState('play')
    setStart(null)
    setSecs(0)
    finished.current = false
  }

  const flags = cells.filter((c) => c.flag).length

  return (
    <div className="relative bg-[#9be37a] p-2 pt-12 md:p-4 md:pt-14" style={{ backgroundImage: 'radial-gradient(rgba(0,0,0,.08) 2px, transparent 2.2px)', backgroundSize: '16px 16px' }}>
      <Hud items={[['DYNAMITE', BOMBS - flags], ['TIME', `${secs}s`], ['BEST', best || '—']]} />
      <div className="mx-auto grid max-w-3xl gap-1 md:gap-1.5" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))` }} onContextMenu={(e) => e.preventDefault()}>
        {cells.map((c, i) => (
          <button
            key={i}
            onClick={() => (flagMode ? flag(i) : dig(i))}
            onContextMenu={(e) => (e.preventDefault(), flag(i))}
            aria-label={c.open ? (c.bomb ? 'Dynamite' : c.n ? `${c.n} nearby` : 'Empty') : c.flag ? 'Flagged' : 'Hidden square'}
            className={`grid aspect-square place-items-center rounded-md border-3 border-ink font-display text-lg leading-none md:text-2xl ${
              c.open ? (c.bomb ? 'bg-red' : 'bg-cream') : 'bg-mint shadow-[0_3px_0_#111] hover:brightness-110 active:translate-y-0.5 active:shadow-none'
            }`}
            style={{ color: NUM_COLORS[c.n] }}
          >
            {c.open ? (c.bomb ? '💥' : c.n || '') : c.flag ? <FlagIcon weight="fill" className="text-red" /> : ''}
          </button>
        ))}
      </div>
      <div className="mt-3 flex justify-center">
        <button className={`btn-arcade btn-sm ${flagMode ? 'btn-red' : 'btn-cream'}`} aria-pressed={flagMode} onClick={() => setFlagMode((f) => !f)}>
          <FlagIcon weight="fill" /> Flag mode: {flagMode ? 'ON' : 'OFF'}
        </button>
      </div>
      {state === 'won' && (
        <Overlay title="FIELD CLEARED!" action="NEW FIELD" onAction={restart}>
          Cleared in {secs}s. Score: {Math.max(100, 2000 - secs * 10)}
        </Overlay>
      )}
      {state === 'lost' && (
        <Overlay title="KA-BOOM!" action="TRY AGAIN" onAction={restart} tone="red">
          You found the dynamite the hard way.
        </Overlay>
      )}
    </div>
  )
}
