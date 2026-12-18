import { useEffect, useRef, useState } from 'react'
import type { GameProps } from '../data/games'
import { Hud, INK, Overlay, PAL, bigText, canvasPoint, inkRect, useHeldKeys, useLoop } from './kit'
import { clamp, rand } from '../lib/util'
import { sfx } from '../lib/sound'

const W = 800
const H = 500

interface Rock {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  rot: number
  spin: number
  shape: number[]
}
interface Fuel {
  x: number
  y: number
  vx: number
}
interface State {
  x: number
  y: number
  target: { x: number; y: number } | null
  rocks: Rock[]
  fuel: Fuel[]
  stars: Array<[number, number, number]>
  t: number
  spawn: number
  bonus: number
  popups: Array<{ x: number; y: number; t: number }>
}

const fresh = (): State => ({
  x: 140,
  y: H / 2,
  target: null,
  rocks: [],
  fuel: [],
  stars: Array.from({ length: 70 }, (): [number, number, number] => [Math.random() * W, Math.random() * H, rand(0.3, 1.4)]),
  t: 0,
  spawn: 0,
  bonus: 0,
  popups: [],
})

const scoreOf = (st: State) => Math.floor(st.t * 10) + st.bonus

export default function AsteroidAlley({ onFinish, best }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const s = useRef<State>(fresh())
  const [phase, setPhase] = useState<'ready' | 'play' | 'over'>('ready')
  const [score, setScore] = useState(0)
  const held = useHeldKeys()

  const start = () => {
    s.current = fresh()
    setScore(0)
    setPhase('play')
  }

  const draw = () => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const st = s.current
    ctx.fillStyle = PAL.navy
    ctx.fillRect(0, 0, W, H)
    for (const [x, y, z] of st.stars) {
      ctx.fillStyle = `rgba(255,243,214,${0.3 + z * 0.4})`
      ctx.fillRect(x, y, z * 2.2, z * 2.2)
    }
    // ringed planet
    ctx.save()
    ctx.translate(680, 90)
    ctx.fillStyle = PAL.pink
    ctx.strokeStyle = INK
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(0, 0, 38, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.ellipse(0, 0, 66, 14, -0.3, 0, Math.PI * 2)
    ctx.strokeStyle = PAL.gold
    ctx.lineWidth = 7
    ctx.stroke()
    ctx.restore()
    for (const f of st.fuel) {
      inkRect(ctx, f.x - 13, f.y - 17, 26, 34, PAL.mint, 5, 3)
      ctx.font = '18px "Luckiest Guy"'
      ctx.fillStyle = INK
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('F', f.x, f.y + 2)
    }
    for (const r of st.rocks) {
      ctx.save()
      ctx.translate(r.x, r.y)
      ctx.rotate(r.rot)
      ctx.beginPath()
      r.shape.forEach((k, i) => {
        const a = (i / r.shape.length) * Math.PI * 2
        ctx.lineTo(Math.cos(a) * r.r * k, Math.sin(a) * r.r * k)
      })
      ctx.closePath()
      ctx.fillStyle = '#a0785a'
      ctx.fill()
      ctx.lineWidth = 4
      ctx.strokeStyle = INK
      ctx.stroke()
      ctx.fillStyle = '#7a5a40'
      ctx.beginPath()
      ctx.arc(r.r * 0.3, -r.r * 0.2, r.r * 0.22, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    }
    // rocket
    ctx.save()
    ctx.translate(st.x, st.y)
    const flame = 10 + Math.sin(st.t * 40) * 5
    ctx.fillStyle = PAL.gold
    ctx.strokeStyle = INK
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(-26, -7)
    ctx.lineTo(-26 - flame - 10, 0)
    ctx.lineTo(-26, 7)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = PAL.red
    ctx.beginPath()
    ctx.moveTo(-18, -12)
    ctx.lineTo(-30, -24)
    ctx.lineTo(-6, -12)
    ctx.moveTo(-18, 12)
    ctx.lineTo(-30, 24)
    ctx.lineTo(-6, 12)
    ctx.fill()
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(32, 0)
    ctx.quadraticCurveTo(12, -20, -26, -13)
    ctx.lineTo(-26, 13)
    ctx.quadraticCurveTo(12, 20, 32, 0)
    ctx.fillStyle = PAL.cream
    ctx.fill()
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(6, 0, 7, 0, Math.PI * 2)
    ctx.fillStyle = PAL.sky
    ctx.fill()
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.restore()
    for (const p of st.popups) bigText(ctx, '+50', p.x, p.y - p.t * 40, 26, PAL.mint)
  }

  useLoop((dt) => {
    const st = s.current
    st.t += dt
    const k = held.current
    const dx = (k.has('arrowright') || k.has('d') ? 1 : 0) - (k.has('arrowleft') || k.has('a') ? 1 : 0)
    const dy = (k.has('arrowdown') || k.has('s') ? 1 : 0) - (k.has('arrowup') || k.has('w') ? 1 : 0)
    if (dx || dy) st.target = null
    if (st.target) {
      st.x += clamp(st.target.x - st.x, -420 * dt, 420 * dt)
      st.y += clamp(st.target.y - st.y, -420 * dt, 420 * dt)
    } else {
      st.x += dx * 360 * dt
      st.y += dy * 360 * dt
    }
    st.x = clamp(st.x, 40, W - 40)
    st.y = clamp(st.y, 30, H - 30)

    for (const star of st.stars) {
      star[0] -= star[2] * 120 * dt
      if (star[0] < 0) star[0] = W
    }
    const difficulty = 1 + st.t / 25
    st.spawn -= dt
    if (st.spawn <= 0) {
      st.spawn = Math.max(0.22, 0.8 / difficulty)
      const r = rand(16, 42)
      st.rocks.push({
        x: W + r,
        y: rand(r, H - r),
        r,
        vx: -rand(170, 260) * difficulty,
        vy: rand(-40, 40),
        rot: 0,
        spin: rand(-2, 2),
        shape: Array.from({ length: 9 }, () => rand(0.78, 1.08)),
      })
      if (Math.random() < 0.18) st.fuel.push({ x: W + 20, y: rand(40, H - 40), vx: -200 })
    }
    for (const r of st.rocks) {
      r.x += r.vx * dt
      r.y += r.vy * dt
      r.rot += r.spin * dt
      if (r.y < r.r || r.y > H - r.r) r.vy *= -1
    }
    st.rocks = st.rocks.filter((r) => r.x > -60)
    for (const f of st.fuel) f.x += f.vx * dt
    st.fuel = st.fuel.filter((f) => {
      if (Math.hypot(f.x - st.x, f.y - st.y) < 34) {
        st.bonus += 50
        st.popups.push({ x: f.x, y: f.y, t: 0 })
        sfx.coin()
        return false
      }
      return f.x > -30
    })
    st.popups.forEach((p) => (p.t += dt))
    st.popups = st.popups.filter((p) => p.t < 0.8)

    if (st.rocks.some((r) => Math.hypot(r.x - st.x, r.y - st.y) < r.r * 0.85 + 16)) {
      sfx.boom()
      setPhase('over')
      onFinish(scoreOf(st))
    }
    const sc = scoreOf(st)
    setScore((old) => (old === sc ? old : sc))
    draw()
  }, phase === 'play')

  useEffect(draw, [])

  const steer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== 'play') return
    if (e.pointerType === 'mouse' && e.buttons === 0) return
    s.current.target = canvasPoint(e.currentTarget, e)
  }

  return (
    <div className="relative select-none">
      <canvas ref={canvas} width={W} height={H} className="game-canvas" aria-label="Asteroid Alley game" onPointerDown={steer} onPointerMove={steer} />
      <Hud items={[['SCORE', score], ['BEST', Math.max(best, score)]]} />
      {phase === 'ready' && (
        <Overlay title="Asteroid Alley" onAction={start}>
          Fly with the arrow keys (or drag). Dodge rocks, grab fuel cans for +50!
        </Overlay>
      )}
      {phase === 'over' && (
        <Overlay title="KER-RUNCH!" action="FLY AGAIN" onAction={start} tone="red">
          Score: {score}
        </Overlay>
      )}
    </div>
  )
}
