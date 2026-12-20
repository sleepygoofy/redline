import { useEffect, useRef } from 'react'
import { geoGraticule10, geoOrthographic, geoPath } from 'd3-geo'
import { loadLand } from './land'
import { useSettings, motionReduced } from '../../store/settings'

// the big dark globe behind everything. canvas + d3-geo, turns slowly.
// still = draw one frame and stop (players, reduced motion, slow machines)

const SPEED = 2.2 // degrees a second. slow on purpose

let tooSlow = false

export function Globe({ still = false }: { still?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const motion = useSettings((s) => s.motion)
  const animated = useSettings((s) => s.animatedBg)
  const moving = !still && animated && !motionReduced(motion) && !tooSlow

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let land: Awaited<ReturnType<typeof loadLand>> | null = null
    let raf = 0
    let dead = false
    let spin = Number(sessionStorage.getItem('rl.globe') ?? -20) // keep the angle between pages
    const grid = geoGraticule10()
    const proj = geoOrthographic().clipAngle(90)
    const path = geoPath(proj, ctx)

    const size = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      canvas.width = Math.round(innerWidth * dpr)
      canvas.height = Math.round(innerHeight * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      // globe is way bigger than the screen, like you're right up close to it
      const r = Math.max(innerWidth, innerHeight * 1.4) * 0.62
      proj.scale(r).translate([innerWidth / 2, innerHeight * 0.56])
    }

    const draw = () => {
      proj.rotate([spin, -18, 0])
      ctx.clearRect(0, 0, innerWidth, innerHeight)
      ctx.beginPath()
      path({ type: 'Sphere' })
      ctx.fillStyle = '#0a0e0e'
      ctx.fill()
      if (land) {
        ctx.beginPath()
        path(land)
        ctx.fillStyle = '#1b201f'
        ctx.fill()
      }
      ctx.beginPath()
      path(grid)
      ctx.strokeStyle = 'rgba(200,220,215,.06)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.beginPath()
      path({ type: 'Sphere' })
      ctx.strokeStyle = 'rgba(200,220,215,.08)'
      ctx.lineWidth = 2
      ctx.stroke()
    }

    // fps check: if it can't hold ~24fps after warming up, stop turning for the rest of the visit
    let last = 0
    let frames = 0
    let t0 = 0
    const loop = (now: number) => {
      if (dead) return
      raf = requestAnimationFrame(loop)
      if (document.hidden) return
      if (!last) last = now
      const dt = Math.min(now - last, 100)
      if (dt < 33) return // ~30fps is plenty for something this slow
      last = now
      spin += (SPEED * dt) / 1000
      draw()
      if (!t0) t0 = now + 1500
      else if (now > t0) {
        frames++
        if (now - t0 > 3000) {
          if (frames / 3 < 18) {
            tooSlow = true
            cancelAnimationFrame(raf)
          }
          t0 = Infinity
        }
      }
    }

    size()
    draw()
    loadLand().then((l) => {
      if (dead) return
      land = l
      draw()
      canvas.style.opacity = '1'
      if (moving) raf = requestAnimationFrame(loop)
    })
    const onResize = () => (size(), draw())
    addEventListener('resize', onResize)
    return () => {
      dead = true
      cancelAnimationFrame(raf)
      removeEventListener('resize', onResize)
      sessionStorage.setItem('rl.globe', String(spin % 360))
    }
  }, [moving])

  return (
    <div className="globe" aria-hidden>
      <canvas ref={ref} />
    </div>
  )
}
