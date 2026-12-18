import { useEffect, useState } from 'react'
import type { GameProps } from '../data/games'
import { Hud } from './kit'
import { sfx } from '../lib/sound'

type Mark = 'X' | 'O' | null
const LINES = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

function winner(b: Mark[]): { mark: Mark; line: number[] } | null {
  for (const l of LINES) if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) return { mark: b[l[0]], line: l }
  return null
}

function minimax(b: Mark[], turn: 'X' | 'O', depth = 0): number {
  const w = winner(b)
  if (w) return w.mark === 'O' ? 10 - depth : depth - 10
  if (b.every(Boolean)) return 0
  const scores = b.map((m, i) => {
    if (m) return null
    const next = [...b]
    next[i] = turn
    return minimax(next, turn === 'O' ? 'X' : 'O', depth + 1)
  }).filter((s): s is number => s !== null)
  return turn === 'O' ? Math.max(...scores) : Math.min(...scores)
}

function cpuMove(b: Mark[], level: 'easy' | 'hard'): number {
  const free = b.map((m, i) => (m ? -1 : i)).filter((i) => i >= 0)
  if (level === 'easy' && Math.random() < 0.6) return free[Math.floor(Math.random() * free.length)]
  let bestScore = -Infinity
  let bestMove = free[0]
  for (const i of free) {
    const next = [...b]
    next[i] = 'O'
    const s = minimax(next, 'X')
    if (s > bestScore) {
      bestScore = s
      bestMove = i
    }
  }
  return bestMove
}

export default function TicTacToon({ onFinish, best }: GameProps) {
  const [board, setBoard] = useState<Mark[]>(Array(9).fill(null))
  const [level, setLevel] = useState<'easy' | 'hard'>('easy')
  const [streak, setStreak] = useState(0)
  const [tally, setTally] = useState({ w: 0, l: 0, d: 0 })
  const [thinking, setThinking] = useState(false)

  const result = winner(board)
  const draw = !result && board.every(Boolean)
  const over = !!result || draw

  useEffect(() => {
    if (!thinking || over) return
    const t = setTimeout(() => {
      setBoard((b) => {
        const next = [...b]
        next[cpuMove(b, level)] = 'O'
        return next
      })
      setThinking(false)
      sfx.pop()
    }, 450)
    return () => clearTimeout(t)
  }, [thinking, over, level])

  useEffect(() => {
    if (!over) return
    if (result?.mark === 'X') {
      const s = streak + 1
      setStreak(s)
      setTally((t) => ({ ...t, w: t.w + 1 }))
      sfx.win()
      onFinish(s)
    } else if (result?.mark === 'O') {
      setStreak(0)
      setTally((t) => ({ ...t, l: t.l + 1 }))
      sfx.lose()
    } else {
      setTally((t) => ({ ...t, d: t.d + 1 }))
      sfx.boing()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over])

  const play = (i: number) => {
    if (board[i] || over || thinking) return
    const next = [...board]
    next[i] = 'X'
    setBoard(next)
    sfx.click()
    if (!winner(next) && !next.every(Boolean)) setThinking(true)
  }

  const reset = () => {
    setBoard(Array(9).fill(null))
    setThinking(false)
  }

  const message = result ? (result.mark === 'X' ? 'YOU WIN! 🎉' : 'ROBOT WINS!') : draw ? "IT'S A DRAW!" : thinking ? 'Robot is thinking…' : 'Your turn: you are X'

  return (
    <div className="relative flex flex-col items-center gap-3 bg-blue p-4 pt-12 md:flex-row md:justify-center md:gap-8 md:p-6 md:pt-14" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,.12) 2px, transparent 2.2px)', backgroundSize: '18px 18px' }}>
      <Hud items={[['STREAK', streak], ['W/L/D', `${tally.w}/${tally.l}/${tally.d}`], ['BEST', best || '—']]} />
      <div className="grid w-full max-w-[340px] grid-cols-3 gap-2 rounded-2xl border-4 border-ink bg-cream p-2 shadow-[6px_6px_0_#111]">
        {board.map((m, i) => (
          <button
            key={i}
            onClick={() => play(i)}
            aria-label={m ? `Square ${i + 1}: ${m}` : `Square ${i + 1}: empty`}
            className={`grid aspect-square place-items-center rounded-xl border-4 border-ink font-display text-6xl transition ${result?.line.includes(i) ? 'bg-gold' : 'bg-white hover:bg-sky/40'}`}
            style={{ color: m === 'X' ? '#e8202a' : '#2a7be4', textShadow: '3px 3px 0 #111' }}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="flex flex-col items-center gap-3 md:items-start">
        <p className="rounded-xl border-4 border-ink bg-gold px-4 py-2 font-display text-2xl text-ink shadow-[4px_4px_0_#111]" role="status">
          {message}
        </p>
        <div className="flex gap-2" role="group" aria-label="Difficulty">
          {(['easy', 'hard'] as const).map((l) => (
            <button key={l} className="chip" aria-pressed={level === l} onClick={() => (setLevel(l), reset(), setStreak(0))}>
              {l === 'easy' ? 'Easy robot' : 'Hard robot'}
            </button>
          ))}
        </div>
        <button className="btn-arcade btn-gold" onClick={reset}>
          {over ? 'Next round' : 'Restart round'}
        </button>
      </div>
    </div>
  )
}
