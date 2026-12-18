import { useEffect, useRef, useState } from 'react'
import { Application, Container, Graphics } from 'pixi.js'
import type { GameProps } from '../data/games'
import { Hud, Overlay, useHeldKeys } from './kit'
import { clamp, rand } from '../lib/util'
import { sfx } from '../lib/sound'
import { ErrorState } from '../components/ui/States'

const W = 800
const H = 500
const INK = 0x111111

interface Faller {
  g: Graphics
  kind: 'star' | 'bomb' | 'gold'
  vy: number
  spin: number
}

function makeStar(gold: boolean) {
  const g = new Graphics()
  g.star(0, 0, 5, gold ? 24 : 18, gold ? 11 : 8).fill(gold ? 0xffe08a : 0xffc21a).stroke({ width: 3.5, color: INK, join: 'round' })
  g.circle(-5, -6, 3).fill(0xffffff)
  return g
}

function makeBomb() {
  const g = new Graphics()
  g.circle(0, 0, 17).fill(0x2a2a3a).stroke({ width: 3.5, color: INK })
  g.rect(-6, -24, 12, 8).fill(0x555566).stroke({ width: 3, color: INK })
  g.moveTo(0, -24).quadraticCurveTo(8, -36, 14, -34).stroke({ width: 3, color: INK })
  g.circle(15, -35, 5).fill(0xff9f43)
  g.circle(-6, -6, 4).fill(0x666677)
  return g
}

function makeBasket() {
  const g = new Graphics()
  g.poly([-60, -10, 60, -10, 48, 34, -48, 34]).fill(0xe8202a).stroke({ width: 4, color: INK, join: 'round' })
  g.rect(-52, 2, 104, 6).fill(0xffc21a)
  g.rect(-50, 16, 100, 6).fill(0xffc21a)
  g.roundRect(-66, -18, 132, 12, 6).fill(0xfff3d6).stroke({ width: 4, color: INK })
  return g
}

export default function StarCatcher({ onFinish, best }: GameProps) {
  const host = useRef<HTMLDivElement>(null)
  const [phase, setPhase] = useState<'loading' | 'ready' | 'play' | 'over'>('loading')
  const [hud, setHud] = useState({ score: 0, lives: 3 })
  const [error, setError] = useState<string | null>(null)
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const held = useHeldKeys()
  const game = useRef({ x: W / 2, targetX: null as number | null, score: 0, lives: 3, spawn: 0, t: 0, fallers: [] as Faller[], layer: null as Container | null, basket: null as Graphics | null })
  const finishRef = useRef(onFinish)
  finishRef.current = onFinish

  useEffect(() => {
    let destroyed = false
    let app: Application | null = null
    const run = async () => {
      const a = new Application()
      await a.init({ width: W, height: H, background: 0x14204a, antialias: true, resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true })
      if (destroyed) {
        a.destroy(true)
        return
      }
      app = a
      a.canvas.classList.add('game-canvas')
      a.canvas.style.width = '100%'
      a.canvas.style.height = 'auto'
      a.canvas.setAttribute('aria-label', 'Star Catcher game')
      host.current?.prepend(a.canvas)

      // scenery: painted night sky, moon and rooftops
      const sky = new Graphics()
      for (let i = 0; i < 60; i++) sky.circle(rand(0, W), rand(0, H - 140), rand(1, 2.4)).fill({ color: 0xfff3d6, alpha: rand(0.25, 0.8) })
      sky.circle(660, 90, 46).fill(0xfff3d6).stroke({ width: 4, color: INK })
      sky.circle(645, 80, 9).fill(0xf6e0ad)
      sky.circle(676, 104, 6).fill(0xf6e0ad)
      const roofs = [0, 90, 170, 280, 360, 470, 560, 650, 730]
      roofs.forEach((x, i) => {
        const h = 50 + ((i * 37) % 60)
        sky.rect(x, H - h, 92, h).fill(i % 2 ? 0x22336e : 0x1b2a5c).stroke({ width: 3, color: INK })
        sky.rect(x + 18, H - h + 16, 12, 14).fill(0xffc21a)
        if (i % 3 === 0) sky.rect(x + 54, H - h + 16, 12, 14).fill(0xffc21a)
      })
      a.stage.addChild(sky)
      const layer = new Container()
      a.stage.addChild(layer)
      const basket = makeBasket()
      basket.y = H - 52
      a.stage.addChild(basket)
      game.current.layer = layer
      game.current.basket = basket

      a.ticker.add((ticker) => {
        const g = game.current
        const dt = Math.min(0.05, ticker.deltaMS / 1000)
        const kb = (held.current.has('arrowright') || held.current.has('d') ? 1 : 0) - (held.current.has('arrowleft') || held.current.has('a') ? 1 : 0)
        if (kb) g.targetX = null
        g.x = g.targetX !== null ? g.x + clamp(g.targetX - g.x, -900 * dt, 900 * dt) : g.x + kb * 560 * dt
        g.x = clamp(g.x, 66, W - 66)
        basket.x = g.x
        if (phaseRef.current !== 'play') return
        g.t += dt
        g.spawn -= dt
        if (g.spawn <= 0) {
          g.spawn = Math.max(0.28, 0.9 - g.t / 60)
          const r = Math.random()
          const kind: Faller['kind'] = r < 0.22 + Math.min(g.t / 200, 0.15) ? 'bomb' : r > 0.93 ? 'gold' : 'star'
          const gr = kind === 'bomb' ? makeBomb() : makeStar(kind === 'gold')
          gr.x = rand(40, W - 40)
          gr.y = -30
          layer.addChild(gr)
          g.fallers.push({ g: gr, kind, vy: rand(150, 230) + g.t * 3, spin: rand(-3, 3) })
        }
        for (const f of g.fallers) {
          f.g.y += f.vy * dt
          f.g.rotation += f.spin * dt * (f.kind === 'bomb' ? 0.2 : 1)
        }
        g.fallers = g.fallers.filter((f) => {
          const caught = f.g.y > H - 80 && f.g.y < H - 30 && Math.abs(f.g.x - g.x) < 64
          const missed = f.g.y > H + 30
          if (!caught && !missed) return true
          layer.removeChild(f.g)
          f.g.destroy()
          if (caught) {
            if (f.kind === 'bomb') {
              g.lives--
              sfx.boom()
            } else {
              g.score += f.kind === 'gold' ? 5 : 1
              sfx.coin()
            }
          } else if (f.kind !== 'bomb') {
            g.lives--
            sfx.hit()
          }
          return false
        })
        setHud((h) => (h.score === g.score && h.lives === g.lives ? h : { score: g.score, lives: g.lives }))
        if (g.lives <= 0) {
          setPhase('over')
          finishRef.current(g.score)
        }
      })
      setPhase('ready')
    }
    run().catch((e: unknown) => setError(e instanceof Error ? e.message : 'Could not start the graphics engine.'))
    return () => {
      destroyed = true
      app?.destroy(true, { children: true })
    }
  }, [held])

  const start = () => {
    const g = game.current
    g.fallers.forEach((f) => f.g.destroy())
    g.layer?.removeChildren()
    Object.assign(g, { score: 0, lives: 3, spawn: 0.5, t: 0, fallers: [] })
    setHud({ score: 0, lives: 3 })
    setPhase('play')
  }

  if (error) return <ErrorState title="Star Catcher couldn't start" message={`Your browser couldn't start WebGL/WebGPU graphics (${error}). Try another browser or enable hardware acceleration.`} />

  return (
    <div
      ref={host}
      className="relative aspect-[16/10] touch-none select-none bg-navy"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect()
        game.current.targetX = ((e.clientX - r.left) / r.width) * W
      }}
    >
      <Hud items={[['STARS', hud.score], ['LIVES', '♥'.repeat(Math.max(0, hud.lives)) || '—'], ['BEST', Math.max(best, hud.score)]]} />
      {phase === 'loading' && <p className="comic-label absolute inset-0 grid place-items-center text-3xl text-cream">Warming up PixiJS…</p>}
      {phase === 'ready' && (
        <Overlay title="Star Catcher" onAction={start}>
          Catch falling stars (gold ones are worth 5). Don’t catch bombs, and don’t let stars hit the ground!
        </Overlay>
      )}
      {phase === 'over' && (
        <Overlay title="LIGHTS OUT!" action="AGAIN" onAction={start} tone="red">
          You caught {hud.score} star{hud.score === 1 ? '' : 's'}.
        </Overlay>
      )}
    </div>
  )
}
