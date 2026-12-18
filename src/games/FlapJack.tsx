import { useEffect, useRef, useState } from 'react'
import type { GameProps } from '../data/games'
import { Hud, INK, Overlay, PAL, bigText, eyes, inkRect, useHeldKeys, useLoop } from './kit'
import { sfx } from '../lib/sound'

const W = 800
const H = 500
const GAP = 165
const PIPE_W = 80

interface Pipe {
  x: number
  gapY: number
  scored: boolean
}
interface State {
  y: number
  vy: number
  pipes: Pipe[]
  score: number
  t: number
  clouds: Array<[number, number, number]>
  dead: boolean
}

const fresh = (): State => ({
  y: H / 2,
  vy: 0,
  pipes: [],
  score: 0,
  t: 0,
  clouds: Array.from({ length: 5 }, (_, i): [number, number, number] => [i * 190, 40 + Math.random() * 160, 0.6 + Math.random() * 0.6]),
  dead: false,
})

export default function FlapJack({ onFinish, best }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const s = useRef<State>(fresh())
  const [phase, setPhase] = useState<'ready' | 'play' | 'over'>('ready')
  const [score, setScore] = useState(0)

  const flap = () => {
    if (phase !== 'play') return
    s.current.vy = -360
    sfx.flap()
  }
  useHeldKeys((k) => (k === ' ' || k === 'arrowup' || k === 'w') && flap())

  const start = () => {
    s.current = fresh()
    setScore(0)
    setPhase('play')
  }

  const draw = () => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const st = s.current
    ctx.fillStyle = PAL.sky
    ctx.fillRect(0, 0, W, H)
    // clouds
    for (const [x, y, sc] of st.clouds) {
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(sc, sc)
      ctx.fillStyle = '#fff'
      ctx.strokeStyle = INK
      ctx.lineWidth = 4
      ctx.beginPath()
      ctx.arc(0, 20, 22, Math.PI * 0.5, Math.PI * 1.5)
      ctx.arc(30, 0, 30, Math.PI, Math.PI * 1.9)
      ctx.arc(70, 14, 24, Math.PI * 1.3, Math.PI * 0.5)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()
    }
    // hills
    ctx.fillStyle = PAL.mint
    ctx.strokeStyle = INK
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(0, H)
    for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H - 50 - Math.sin((x + st.t * 40) / 90) * 18)
    ctx.lineTo(W, H)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    // syrup smokestacks
    for (const p of st.pipes) {
      inkRect(ctx, p.x, -10, PIPE_W, p.gapY - GAP / 2 + 10, PAL.red, 6)
      inkRect(ctx, p.x - 8, p.gapY - GAP / 2 - 26, PIPE_W + 16, 26, PAL.red, 6)
      inkRect(ctx, p.x, p.gapY + GAP / 2, PIPE_W, H - p.gapY, PAL.red, 6)
      inkRect(ctx, p.x - 8, p.gapY + GAP / 2, PIPE_W + 16, 26, PAL.red, 6)
      ctx.fillStyle = 'rgba(255,255,255,.45)'
      ctx.fillRect(p.x + 10, 0, 8, p.gapY - GAP / 2 - 30)
      ctx.fillRect(p.x + 10, p.gapY + GAP / 2 + 30, 8, H)
      // syrup drip
      ctx.fillStyle = '#7a3b00'
      ctx.beginPath()
      ctx.roundRect(p.x + 50, p.gapY - GAP / 2, 10, 14 + Math.sin(st.t * 3 + p.x) * 6, 5)
      ctx.fill()
    }
    // the flapjack
    const x = 200
    ctx.save()
    ctx.translate(x, st.y)
    ctx.rotate(Math.max(-0.5, Math.min(0.9, st.vy / 600)))
    const wing = Math.sin(st.t * 22) * 10
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = INK
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.ellipse(-14, -14 - wing, 22, 10, -0.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(0, 6, 34, 14, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#e09a00'
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(0, 0, 34, 14, 0, 0, Math.PI * 2)
    ctx.fillStyle = PAL.gold
    ctx.fill()
    ctx.stroke()
    inkRect(ctx, -8, -12, 16, 9, PAL.cream, 2, 2)
    ctx.restore()
    eyes(ctx, x + 12, st.y + 2, 5, 1, st.vy > 0 ? 0.6 : -0.4)
    if (phase === 'play' && st.score === 0 && st.pipes.length === 0) bigText(ctx, 'TAP TO FLAP!', W / 2, 110, 48)
  }

  useLoop((dt) => {
    const st = s.current
    st.t += dt
    st.vy = Math.min(st.vy + 1100 * dt, 700)
    st.y += st.vy * dt
    const speed = 200 + Math.min(st.score * 4, 120)
    for (const c of st.clouds) {
      c[0] -= speed * 0.25 * dt * c[2]
      if (c[0] < -120) c[0] = W + 40
    }
    if (!st.pipes.length || st.pipes[st.pipes.length - 1].x < W - 280) st.pipes.push({ x: W + 20, gapY: 120 + Math.random() * (H - 280), scored: false })
    for (const p of st.pipes) {
      p.x -= speed * dt
      if (!p.scored && p.x + PIPE_W < 200) {
        p.scored = true
        st.score++
        setScore(st.score)
        sfx.coin()
      }
    }
    st.pipes = st.pipes.filter((p) => p.x > -120)
    const hitPipe = st.pipes.some((p) => 200 + 30 > p.x - 8 && 200 - 30 < p.x + PIPE_W + 8 && (st.y - 14 < p.gapY - GAP / 2 || st.y + 14 > p.gapY + GAP / 2))
    if (hitPipe || st.y > H - 40 || st.y < -40) {
      sfx.boom()
      setPhase('over')
      onFinish(st.score)
    }
    draw()
  }, phase === 'play')

  useEffect(draw, [])

  return (
    <div className="relative select-none">
      <canvas ref={canvas} width={W} height={H} className="game-canvas" aria-label="Flap Jack game" onPointerDown={flap} />
      <Hud items={[['GAPS', score], ['BEST', Math.max(best, score)]]} />
      {phase === 'ready' && (
        <Overlay title="Flap Jack" onAction={start}>
          Click, tap or press Space to flap. Squeeze through the syrup stacks!
        </Overlay>
      )}
      {phase === 'over' && (
        <Overlay title="SPLAT!" action="FLAP AGAIN" onAction={start} tone="red">
          You cleared {score} gap{score === 1 ? '' : 's'}.
        </Overlay>
      )}
    </div>
  )
}
