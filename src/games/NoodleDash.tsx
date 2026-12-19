import { useEffect, useRef, useState } from 'react'
import { ArrowDownIcon, ArrowLeftIcon, ArrowRightIcon, ArrowUpIcon } from '../components/art/icons'
import type { GameProps } from '../data/games'
import { Hud, INK, Overlay, PAL, dots, eyes, inkCircle, useHeldKeys, useLoop, useSwipe } from './kit'
import { sfx } from '../lib/sound'

const W = 800
const H = 500
const CELL = 25
const COLS = W / CELL
const ROWS = H / CELL
type Dir = 'up' | 'down' | 'left' | 'right'
const VEC: Record<Dir, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }
const OPP: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' }

interface State {
  body: Array<[number, number]>
  dir: Dir
  queue: Dir[]
  food: [number, number]
  acc: number
  score: number
}

function freshState(): State {
  const body: Array<[number, number]> = [
    [8, 10],
    [7, 10],
    [6, 10],
  ]
  return { body, dir: 'right', queue: [], food: placeFood(body), acc: 0, score: 0 }
}

function placeFood(body: Array<[number, number]>): [number, number] {
  for (;;) {
    const f: [number, number] = [Math.floor(Math.random() * COLS), Math.floor(Math.random() * ROWS)]
    if (!body.some(([x, y]) => x === f[0] && y === f[1])) return f
  }
}

export default function NoodleDash({ onFinish, best }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const s = useRef<State>(freshState())
  const [phase, setPhase] = useState<'ready' | 'play' | 'paused' | 'over'>('ready')
  const [score, setScore] = useState(0)

  const turn = (d: Dir) => {
    const st = s.current
    const last = st.queue[st.queue.length - 1] ?? st.dir
    if (d !== last && d !== OPP[last] && st.queue.length < 3) st.queue.push(d)
  }

  useHeldKeys((k) => {
    const map: Record<string, Dir> = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' }
    if (map[k] && phase === 'play') turn(map[k])
    if ((k === 'p' || k === ' ') && (phase === 'play' || phase === 'paused')) setPhase((p) => (p === 'play' ? 'paused' : 'play'))
  })
  useSwipe(wrap, (d) => phase === 'play' && turn(d))

  const start = () => {
    s.current = freshState()
    setScore(0)
    setPhase('play')
    sfx.click()
  }

  const draw = () => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const st = s.current
    ctx.fillStyle = PAL.cream
    ctx.fillRect(0, 0, W, H)
    dots(ctx, W, H, 'rgba(232,32,42,.12)', 25, 2.5)
    // checkered tablecloth edge
    for (let x = 0; x < W; x += 25) {
      ctx.fillStyle = (x / 25) % 2 ? PAL.red : '#fff'
      ctx.fillRect(x, 0, 25, 8)
      ctx.fillRect(x, H - 8, 25, 8)
    }
    // meatball
    const [fx, fy] = st.food
    inkCircle(ctx, fx * CELL + CELL / 2, fy * CELL + CELL / 2, CELL / 2 - 1, '#b3121b', 3)
    ctx.fillStyle = '#fff'
    ctx.fillRect(fx * CELL + 7, fy * CELL + 6, 4, 4)
    // noodle body (outline pass then fill pass so it reads as one squiggly noodle)
    const pts = st.body.map(([x, y]) => [x * CELL + CELL / 2, y * CELL + CELL / 2])
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const [w, c] of [
      [CELL - 2, INK],
      [CELL - 10, PAL.gold],
    ] as const) {
      ctx.lineWidth = w
      ctx.strokeStyle = c
      ctx.beginPath()
      pts.forEach(([x, y], i) => {
        const prev = pts[i - 1]
        if (i === 0 || (prev && Math.abs(prev[0] - x) + Math.abs(prev[1] - y) > CELL * 1.5)) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.stroke()
    }
    const [hx, hy] = pts[0]
    inkCircle(ctx, hx, hy, CELL / 2 + 2, PAL.gold, 3)
    const [vx, vy] = VEC[st.dir]
    eyes(ctx, hx + vx * 3, hy + vy * 3 - 2, 5, vx, vy)
  }

  useLoop((dt) => {
    const st = s.current
    const speed = Math.max(0.055, 0.13 - st.score * 0.003)
    st.acc += dt
    while (st.acc >= speed) {
      st.acc -= speed
      if (st.queue.length) st.dir = st.queue.shift()!
      const [vx, vy] = VEC[st.dir]
      const head: [number, number] = [(st.body[0][0] + vx + COLS) % COLS, (st.body[0][1] + vy + ROWS) % ROWS]
      const eating = head[0] === st.food[0] && head[1] === st.food[1]
      const bodyToCheck = eating ? st.body : st.body.slice(0, -1)
      if (bodyToCheck.some(([x, y]) => x === head[0] && y === head[1])) {
        sfx.boom()
        setPhase('over')
        onFinish(st.score)
        break
      }
      st.body.unshift(head)
      if (eating) {
        st.score++
        setScore(st.score)
        st.food = placeFood(st.body)
        sfx.coin()
      } else st.body.pop()
    }
    draw()
  }, phase === 'play')

  useEffect(draw, [])

  const pad = (d: Dir, Icon: typeof ArrowUpIcon, cls: string) => (
    <button className={`btn-arcade btn-gold h-14 w-14 p-0 ${cls}`} aria-label={d} onPointerDown={(e) => (e.preventDefault(), phase === 'play' && turn(d))}>
      <Icon weight="bold" size={26} />
    </button>
  )

  return (
    <div>
      <div ref={wrap} className="relative">
        <canvas ref={canvas} width={W} height={H} className="game-canvas" aria-label="Noodle Dash game board" />
        <Hud items={[['MEATBALLS', score], ['BEST', Math.max(best, score)]]} />
        {phase === 'ready' && (
          <Overlay title="Noodle Dash" onAction={start}>
            Slurp meatballs to grow. Edges wrap around — but don’t bite yourself!
          </Overlay>
        )}
        {phase === 'paused' && <Overlay title="Paused" action="RESUME" onAction={() => setPhase('play')} />}
        {phase === 'over' && (
          <Overlay title="SPLAT!" action="AGAIN" onAction={start} tone="red">
            You slurped {score} meatball{score === 1 ? '' : 's'}.
          </Overlay>
        )}
      </div>
      <div className="grid grid-cols-3 justify-items-center gap-2 bg-navy p-3 md:hidden">
        <span />
        {pad('up', ArrowUpIcon, '')}
        <span />
        {pad('left', ArrowLeftIcon, '')}
        {pad('down', ArrowDownIcon, '')}
        {pad('right', ArrowRightIcon, '')}
      </div>
    </div>
  )
}
