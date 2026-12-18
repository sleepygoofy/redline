import { useEffect, useRef, useState } from 'react'
import type { GameProps } from '../data/games'
import { Hud, INK, Overlay, PAL, canvasPoint, dots, eyes, inkCircle, inkRect, useHeldKeys, useLoop } from './kit'
import { clamp } from '../lib/util'
import { sfx } from '../lib/sound'

const W = 800
const H = 500
const COLORS = [PAL.red, PAL.gold, PAL.pink, PAL.mint, PAL.sky]

interface Brick {
  x: number
  y: number
  hp: number
  color: string
}
interface State {
  px: number
  bx: number
  by: number
  vx: number
  vy: number
  stuck: boolean
  bricks: Brick[]
  lives: number
  score: number
  level: number
  squash: number
}

function makeBricks(level: number): Brick[] {
  const rows = Math.min(3 + level, 7)
  const out: Brick[] = []
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < 10; c++) out.push({ x: 25 + c * 75, y: 50 + r * 30, hp: r < level - 1 ? 2 : 1, color: COLORS[r % COLORS.length] })
  return out
}

const fresh = (): State => ({ px: W / 2, bx: W / 2, by: H - 60, vx: 0, vy: 0, stuck: true, bricks: makeBricks(1), lives: 3, score: 0, level: 1, squash: 0 })

export default function BrickBonanza({ onFinish, best }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const s = useRef<State>(fresh())
  const [phase, setPhase] = useState<'ready' | 'play' | 'over'>('ready')
  const [hud, setHud] = useState({ score: 0, lives: 3, level: 1, stuck: true })
  const PW = 120

  const launch = () => {
    const st = s.current
    if (!st.stuck) return
    st.stuck = false
    const speed = 380 + st.level * 30
    const a = (-Math.PI / 2) + (Math.random() - 0.5) * 0.8
    st.vx = Math.cos(a) * speed
    st.vy = Math.sin(a) * speed
    sfx.boing()
  }
  const held = useHeldKeys((k) => phase === 'play' && (k === ' ' || k === 'arrowup') && launch())

  const start = () => {
    s.current = fresh()
    setHud({ score: 0, lives: 3, level: 1, stuck: true })
    setPhase('play')
  }

  const draw = () => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const st = s.current
    ctx.fillStyle = PAL.blue
    ctx.fillRect(0, 0, W, H)
    dots(ctx, W, H, 'rgba(255,255,255,.12)', 20, 2)
    for (const b of st.bricks) {
      inkRect(ctx, b.x, b.y, 68, 24, b.color, 6, 3)
      if (b.hp > 1) {
        ctx.strokeStyle = INK
        ctx.lineWidth = 2
        ctx.strokeRect(b.x + 6, b.y + 6, 56, 12)
      }
      ctx.fillStyle = 'rgba(255,255,255,.55)'
      ctx.fillRect(b.x + 6, b.y + 4, 18, 4)
    }
    // paddle: a cartoon skateboard
    const py = H - 40
    inkRect(ctx, st.px - PW / 2, py, PW, 18, PAL.cream, 9, 4)
    ctx.fillStyle = PAL.red
    ctx.fillRect(st.px - PW / 2 + 10, py + 6, PW - 20, 6)
    inkCircle(ctx, st.px - PW / 2 + 20, py + 24, 7, INK, 2)
    inkCircle(ctx, st.px + PW / 2 - 20, py + 24, 7, INK, 2)
    // ball with face
    const sq = st.squash
    ctx.save()
    ctx.translate(st.bx, st.by)
    ctx.scale(1 + sq * 0.3, 1 - sq * 0.3)
    inkCircle(ctx, 0, 0, 12, '#fff', 3)
    ctx.restore()
    eyes(ctx, st.bx, st.by - 2, 3.5, Math.sign(st.vx), Math.sign(st.vy))
  }

  useLoop((dt) => {
    const st = s.current
    const kb = (held.current.has('arrowright') || held.current.has('d') ? 1 : 0) - (held.current.has('arrowleft') || held.current.has('a') ? 1 : 0)
    st.px = clamp(st.px + kb * 620 * dt, PW / 2, W - PW / 2)
    st.squash = Math.max(0, st.squash - dt * 4)
    if (st.stuck) {
      st.bx = st.px
      st.by = H - 54
      setHud((h) => (h.stuck ? h : { ...h, stuck: true }))
      draw()
      return
    }
    st.bx += st.vx * dt
    st.by += st.vy * dt
    if (st.bx < 12 || st.bx > W - 12) {
      st.vx *= -1
      st.bx = clamp(st.bx, 12, W - 12)
      sfx.hit()
    }
    if (st.by < 12) {
      st.vy = Math.abs(st.vy)
      sfx.hit()
    }
    // paddle
    const py = H - 40
    if (st.vy > 0 && st.by + 12 >= py && st.by < py + 18 && Math.abs(st.bx - st.px) < PW / 2 + 10) {
      const off = (st.bx - st.px) / (PW / 2)
      const speed = Math.hypot(st.vx, st.vy) * 1.015
      const a = -Math.PI / 2 + off * 1.05
      st.vx = Math.cos(a) * speed
      st.vy = Math.sin(a) * speed
      st.by = py - 12
      st.squash = 1
      sfx.boing()
    }
    // bricks
    for (const b of st.bricks) {
      if (st.bx + 12 > b.x && st.bx - 12 < b.x + 68 && st.by + 12 > b.y && st.by - 12 < b.y + 24) {
        const overlapX = Math.min(st.bx + 12 - b.x, b.x + 68 - (st.bx - 12))
        const overlapY = Math.min(st.by + 12 - b.y, b.y + 24 - (st.by - 12))
        if (overlapX < overlapY) st.vx *= -1
        else st.vy *= -1
        b.hp--
        st.score += 10 * st.level
        sfx.pop()
        break
      }
    }
    st.bricks = st.bricks.filter((b) => b.hp > 0)
    if (!st.bricks.length) {
      st.level++
      st.bricks = makeBricks(st.level)
      st.stuck = true
      sfx.win()
    }
    if (st.by > H + 20) {
      st.lives--
      st.stuck = true
      sfx.lose()
      if (st.lives <= 0) {
        setPhase('over')
        onFinish(st.score)
      }
    }
    setHud((h) => (h.score !== st.score || h.lives !== st.lives || h.level !== st.level || h.stuck !== st.stuck ? { score: st.score, lives: st.lives, level: st.level, stuck: st.stuck } : h))
    draw()
  }, phase === 'play')

  useEffect(draw, [])

  return (
    <div className="relative">
      <canvas
        ref={canvas}
        width={W}
        height={H}
        className="game-canvas cursor-none"
        aria-label="Brick Bonanza game board"
        onPointerMove={(e) => {
          if (phase === 'play') s.current.px = clamp(canvasPoint(e.currentTarget, e).x, PW / 2, W - PW / 2)
        }}
        onPointerDown={(e) => {
          if (phase !== 'play') return
          s.current.px = clamp(canvasPoint(e.currentTarget, e).x, PW / 2, W - PW / 2)
          launch()
        }}
      />
      <Hud items={[['SCORE', hud.score], ['LEVEL', hud.level], ['BALLS', '●'.repeat(Math.max(0, hud.lives))]]} />
      {phase === 'play' && hud.stuck && (
        <p className="comic-label pointer-events-none absolute bottom-16 left-0 right-0 text-center text-2xl text-cream" style={{ textShadow: '2px 2px 0 #111' }}>
          Click / tap / Space to launch!
        </p>
      )}
      {phase === 'ready' && (
        <Overlay title="Brick Bonanza" onAction={start}>
          Bounce the ball and bust every brick. Best so far: {best || '—'}
        </Overlay>
      )}
      {phase === 'over' && (
        <Overlay title="GAME OVER" action="AGAIN" onAction={start} tone="red">
          Final score: {hud.score}
        </Overlay>
      )}
    </div>
  )
}
