import { useRef, useState } from 'react'
import type { GameProps } from '../data/games'
import { Hud, Overlay, useHeldKeys, useSwipe } from './kit'
import { sfx } from '../lib/sound'

const N = 4
type Dir = 'up' | 'down' | 'left' | 'right'
interface Tile {
  id: number
  v: number
  r: number
  c: number
  pop?: boolean
}

const COLORS: Record<number, [string, string]> = {
  2: ['#fff3d6', '#111'],
  4: ['#ffe08a', '#111'],
  8: ['#ff9f43', '#111'],
  16: ['#ff7eb6', '#111'],
  32: ['#e8202a', '#fff'],
  64: ['#b3121b', '#fff'],
  128: ['#8fd3ff', '#111'],
  256: ['#2a7be4', '#fff'],
  512: ['#8b5cf6', '#fff'],
  1024: ['#3ccf8e', '#111'],
  2048: ['#ffc21a', '#111'],
}

let nextId = 1
function spawn(tiles: Tile[]): Tile[] {
  const free: Array<[number, number]> = []
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!tiles.some((t) => t.r === r && t.c === c)) free.push([r, c])
  if (!free.length) return tiles
  const [r, c] = free[Math.floor(Math.random() * free.length)]
  return [...tiles, { id: nextId++, v: Math.random() < 0.9 ? 2 : 4, r, c, pop: true }]
}

function slide(tiles: Tile[], dir: Dir): { tiles: Tile[]; gained: number; moved: boolean } {
  const horizontal = dir === 'left' || dir === 'right'
  const forward = dir === 'right' || dir === 'down'
  let gained = 0
  let moved = false
  const out: Tile[] = []
  for (let line = 0; line < N; line++) {
    const inLine = tiles
      .filter((t) => (horizontal ? t.r === line : t.c === line))
      .sort((a, b) => (horizontal ? a.c - b.c : a.r - b.r))
    if (forward) inLine.reverse()
    let pos = 0
    for (let i = 0; i < inLine.length; i++) {
      const t = inLine[i]
      const nextT = inLine[i + 1]
      const target = forward ? N - 1 - pos : pos
      let v = t.v
      let pop = false
      if (nextT && nextT.v === t.v) {
        v = t.v * 2
        gained += v
        pop = true
        i++
      }
      const nt: Tile = { id: pop ? nextId++ : t.id, v, r: horizontal ? line : target, c: horizontal ? target : line, pop }
      if (nt.r !== t.r || nt.c !== t.c || pop) moved = true
      out.push(nt)
      pos++
    }
  }
  return { tiles: out, gained, moved }
}

function canMove(tiles: Tile[]) {
  if (tiles.length < N * N) return true
  return (['up', 'down', 'left', 'right'] as Dir[]).some((d) => slide(tiles, d).moved)
}

const start = () => spawn(spawn([]))

export default function Stack2048({ onFinish, best }: GameProps) {
  const [tiles, setTiles] = useState<Tile[]>(start)
  const [score, setScore] = useState(0)
  const [over, setOver] = useState(false)
  const [won, setWon] = useState<'no' | 'show' | 'dismissed'>('no')
  const board = useRef<HTMLDivElement>(null)

  const move = (dir: Dir) => {
    if (over || won === 'show') return
    const res = slide(tiles, dir)
    if (!res.moved) return
    const next = spawn(res.tiles)
    const total = score + res.gained
    setTiles(next)
    setScore(total)
    res.gained ? sfx.pop() : sfx.click()
    if (won === 'no' && next.some((t) => t.v >= 2048)) {
      setWon('show')
      sfx.win()
    }
    if (!canMove(next)) {
      setOver(true)
      sfx.lose()
      onFinish(total)
    }
  }

  useHeldKeys((k) => {
    const map: Record<string, Dir> = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' }
    if (map[k]) move(map[k])
  })
  useSwipe(board, move)

  const restart = () => {
    setTiles(start())
    setScore(0)
    setOver(false)
    setWon('no')
  }

  return (
    <div className="relative grid aspect-[16/10] place-items-center bg-gold p-3" style={{ backgroundImage: 'radial-gradient(rgba(0,0,0,.1) 2px, transparent 2.2px)', backgroundSize: '16px 16px' }}>
      <Hud items={[['SCORE', score], ['BEST', Math.max(best, score)]]} />
      <div ref={board} className="relative aspect-square h-[88%] max-h-full touch-none rounded-2xl border-4 border-ink bg-navy p-[2%] shadow-[6px_6px_0_#111]">
        <div className="relative h-full w-full">
          {Array.from({ length: N * N }).map((_, i) => (
            <div
              key={i}
              className="absolute rounded-xl border-3 border-ink/50 bg-navy-light"
              style={{ width: '23%', height: '23%', left: `${(i % N) * 25.66}%`, top: `${Math.floor(i / N) * 25.66}%` }}
            />
          ))}
          {tiles.map((t) => {
            const [bg, fg] = COLORS[t.v] ?? ['#111', '#ffc21a']
            return (
              <div
                key={t.id}
                className="absolute grid place-items-center rounded-xl border-4 border-ink font-display shadow-[3px_3px_0_#111] transition-all duration-100 ease-out"
                style={{
                  width: '23%',
                  height: '23%',
                  left: `${t.c * 25.66}%`,
                  top: `${t.r * 25.66}%`,
                  background: bg,
                  color: fg,
                  fontSize: t.v >= 1024 ? 'clamp(14px,3.2vw,30px)' : t.v >= 128 ? 'clamp(16px,3.8vw,36px)' : 'clamp(18px,4.6vw,44px)',
                  animation: t.pop ? 'tile-pop .18s ease-out' : undefined,
                }}
              >
                {t.v}
              </div>
            )
          })}
        </div>
      </div>
      <style>{`@keyframes tile-pop{0%{transform:scale(.4)}70%{transform:scale(1.12)}100%{transform:scale(1)}}`}</style>
      {won === 'show' && (
        <Overlay title="2048! YOU DID IT!" action="KEEP GOING" onAction={() => setWon('dismissed')}>
          Score so far: {score}. Keep stacking for a bigger score!
        </Overlay>
      )}
      {over && (
        <Overlay title="BOARD JAMMED!" action="NEW GAME" onAction={restart} tone="red">
          No moves left. Final score: {score}
        </Overlay>
      )}
    </div>
  )
}
