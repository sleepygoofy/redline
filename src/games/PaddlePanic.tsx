import { useEffect, useRef, useState } from 'react'
import type { GameProps } from '../data/games'
import { Hud, INK, Overlay, PAL, bigText, canvasPoint, dots, eyes, inkCircle, inkRect, useHeldKeys, useLoop } from './kit'
import { clamp } from '../lib/util'
import { sfx } from '../lib/sound'

const W = 800
const H = 500
const PH = 90
const PW = 16
const TO_WIN = 7

interface State {
  py: number
  cy: number
  bx: number
  by: number
  vx: number
  vy: number
  you: number
  cpu: number
  serving: boolean
  serveTo: 1 | -1
}

const fresh = (): State => ({ py: H / 2, cy: H / 2, bx: W / 2, by: H / 2, vx: 0, vy: 0, you: 0, cpu: 0, serving: true, serveTo: -1 })

export default function PaddlePanic({ onFinish, best }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const s = useRef<State>(fresh())
  const [phase, setPhase] = useState<'ready' | 'play' | 'over'>('ready')
  const [score, setScore] = useState({ you: 0, cpu: 0 })

  const serve = () => {
    const st = s.current
    if (!st.serving) return
    st.serving = false
    const a = (Math.random() - 0.5) * 0.9
    st.vx = Math.cos(a) * 380 * -st.serveTo * -1
    st.vy = Math.sin(a) * 380
    sfx.boing()
  }
  const held = useHeldKeys((k) => phase === 'play' && k === ' ' && serve())

  const start = () => {
    s.current = fresh()
    setScore({ you: 0, cpu: 0 })
    setPhase('play')
  }

  const draw = () => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const st = s.current
    ctx.fillStyle = PAL.navy
    ctx.fillRect(0, 0, W, H)
    dots(ctx, W, H, 'rgba(139,92,246,.25)', 22, 2)
    ctx.strokeStyle = PAL.cream
    ctx.lineWidth = 5
    ctx.setLineDash([16, 14])
    ctx.beginPath()
    ctx.moveTo(W / 2, 0)
    ctx.lineTo(W / 2, H)
    ctx.stroke()
    ctx.setLineDash([])
    bigText(ctx, String(st.you), W / 2 - 70, 60, 64, PAL.gold)
    bigText(ctx, String(st.cpu), W / 2 + 70, 60, 64, PAL.red)
    inkRect(ctx, 30, st.py - PH / 2, PW, PH, PAL.gold, 6)
    inkRect(ctx, W - 30 - PW, st.cy - PH / 2, PW, PH, PAL.red, 6)
    // robot face on the CPU paddle side
    eyes(ctx, W - 62, st.cy - 4, 5, -1, Math.sign(st.by - st.cy) * 0.6)
    inkCircle(ctx, st.bx, st.by, 11, '#fff', 3)
    if (st.serving) bigText(ctx, 'SPACE / TAP TO SERVE', W / 2, H - 50, 30, PAL.cream)
    ctx.strokeStyle = INK
  }

  useLoop((dt) => {
    const st = s.current
    const kb = (held.current.has('arrowdown') || held.current.has('s') ? 1 : 0) - (held.current.has('arrowup') || held.current.has('w') ? 1 : 0)
    st.py = clamp(st.py + kb * 520 * dt, PH / 2, H - PH / 2)
    // robo-goalie: tracks the ball with limited speed, getting sharper as it falls behind
    const cpuSpeed = 300 + (st.you - st.cpu) * 22 + st.you * 10
    const target = st.vx > 0 ? st.by : H / 2
    st.cy = clamp(st.cy + clamp(target - st.cy, -cpuSpeed * dt, cpuSpeed * dt), PH / 2, H - PH / 2)

    if (st.serving) {
      st.bx = W / 2
      st.by = H / 2
    } else {
      st.bx += st.vx * dt
      st.by += st.vy * dt
      if (st.by < 11 || st.by > H - 11) {
        st.vy *= -1
        st.by = clamp(st.by, 11, H - 11)
        sfx.hit()
      }
      const hit = (paddleX: number, paddleY: number, dirOut: 1 | -1) => {
        const off = (st.by - paddleY) / (PH / 2)
        const speed = Math.min(Math.hypot(st.vx, st.vy) * 1.06, 900)
        const a = off * 0.9
        st.vx = Math.cos(a) * speed * dirOut
        st.vy = Math.sin(a) * speed
        st.bx = paddleX
        sfx.boing()
      }
      if (st.vx < 0 && st.bx - 11 < 30 + PW && st.bx > 20 && Math.abs(st.by - st.py) < PH / 2 + 10) hit(30 + PW + 11, st.py, 1)
      if (st.vx > 0 && st.bx + 11 > W - 30 - PW && st.bx < W - 20 && Math.abs(st.by - st.cy) < PH / 2 + 10) hit(W - 30 - PW - 11, st.cy, -1)
      if (st.bx < -20 || st.bx > W + 20) {
        const youScored = st.bx > W
        if (youScored) st.you++
        else st.cpu++
        youScored ? sfx.coin() : sfx.lose()
        st.serving = true
        st.serveTo = youScored ? 1 : -1
        setScore({ you: st.you, cpu: st.cpu })
        if (st.you >= TO_WIN || st.cpu >= TO_WIN) {
          setPhase('over')
          if (st.you > st.cpu) sfx.win()
          onFinish(st.you - st.cpu)
        }
      }
    }
    draw()
  }, phase === 'play')

  useEffect(draw, [])

  const won = score.you > score.cpu
  return (
    <div className="relative select-none">
      <canvas
        ref={canvas}
        width={W}
        height={H}
        className="game-canvas"
        aria-label="Paddle Panic game"
        onPointerMove={(e) => phase === 'play' && (s.current.py = clamp(canvasPoint(e.currentTarget, e).y, PH / 2, H - PH / 2))}
        onPointerDown={(e) => {
          if (phase !== 'play') return
          s.current.py = clamp(canvasPoint(e.currentTarget, e).y, PH / 2, H - PH / 2)
          serve()
        }}
      />
      <Hud items={[['YOU', score.you], ['FIRST TO', TO_WIN], ['ROBOT', score.cpu]]} />
      {phase === 'ready' && (
        <Overlay title="Paddle Panic" onAction={start}>
          First to {TO_WIN} beats the robo-goalie. Your best winning margin: {best || '—'}
        </Overlay>
      )}
      {phase === 'over' && (
        <Overlay title={won ? 'YOU WIN!' : 'ROBOT WINS!'} action="REMATCH" onAction={start} tone={won ? 'gold' : 'red'}>
          {score.you} – {score.cpu}
        </Overlay>
      )}
    </div>
  )
}
