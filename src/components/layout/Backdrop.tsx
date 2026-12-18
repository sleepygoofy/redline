import { useEffect, useRef, useState } from 'react'
import { useSettings, motionReduced } from '../../store/settings'

/**
 * The page background behind the site frame.
 *
 * - One Vanta.js effect per page (NET, WAVES or CELLS), chosen by section.
 * - The static CSS background is always rendered underneath, so the page looks right
 *   while Vanta loads, when it is skipped, or if WebGL fails.
 * - three.js + Vanta are loaded lazily, only when an effect will actually run.
 * - Skipped entirely when: animations are reduced/off, the setting is off, the window is too
 *   narrow for the background to show around the 1000px site, the device looks low-powered
 *   (≤2 CPU cores, ≤2 GB memory, Save-Data, software WebGL), or it drops frames once running.
 * - Game and movie player pages use the static background so the game/video gets the GPU.
 */

export type Scene = {
  effect: 'net' | 'waves' | 'cells' | 'none'
  /** static fallback colors */
  base: string
  glow: string
  opts?: Record<string, number | boolean>
}

export const SCENES: Record<string, Scene> = {
  home: { effect: 'net', base: '#0b1230', glow: 'rgba(216,31,39,.35)', opts: { color: 0xd81f27, backgroundColor: 0x0b1230, points: 8, maxDistance: 19, spacing: 19, showDots: true } },
  games: { effect: 'waves', base: '#0c1538', glow: 'rgba(47,116,200,.35)', opts: { color: 0x13205a, shininess: 22, waveHeight: 11, waveSpeed: 0.45, zoom: 0.9 } },
  movies: { effect: 'waves', base: '#2a070c', glow: 'rgba(255,194,26,.18)', opts: { color: 0x3c0a12, shininess: 18, waveHeight: 9, waveSpeed: 0.35, zoom: 0.85 } },
  youtube: { effect: 'cells', base: '#0d1433', glow: 'rgba(216,31,39,.25)', opts: { color1: 0x0d1433, color2: 0x30418f, size: 2.2, speed: 0.55 } },
  browser: { effect: 'net', base: '#0a1530', glow: 'rgba(47,116,200,.35)', opts: { color: 0x2f74c8, backgroundColor: 0x0a1530, points: 7, maxDistance: 18, spacing: 20, showDots: false } },
  proxy: { effect: 'cells', base: '#0b1230', glow: 'rgba(255,194,26,.18)', opts: { color1: 0x0b1230, color2: 0x5a4a10, size: 2.4, speed: 0.45 } },
  settings: { effect: 'waves', base: '#101a3e', glow: 'rgba(255,194,26,.2)', opts: { color: 0x1a2656, shininess: 16, waveHeight: 8, waveSpeed: 0.35, zoom: 0.95 } },
  notfound: { effect: 'cells', base: '#1d0b10', glow: 'rgba(216,31,39,.3)', opts: { color1: 0x1d0b10, color2: 0x7a1218, size: 2.6, speed: 0.5 } },
  static: { effect: 'none', base: '#0b1230', glow: 'rgba(216,31,39,.3)' },
}

const MIN_WIDTH = 1100 // below this the 1000px site covers the screen, so there's nothing to animate

let gpuOk: boolean | null = null
function deviceCanAnimate(): boolean {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
  if ((nav.hardwareConcurrency ?? 4) <= 2) return false
  if (nav.deviceMemory !== undefined && nav.deviceMemory <= 2) return false
  if (nav.connection?.saveData) return false
  if (gpuOk === null) {
    try {
      const gl = document.createElement('canvas').getContext('webgl') as WebGLRenderingContext | null
      if (!gl) gpuOk = false
      else {
        const info = gl.getExtension('WEBGL_debug_renderer_info')
        const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''
        gpuOk = !/swiftshader|llvmpipe|software|basic render/i.test(renderer)
        gl.getExtension('WEBGL_lose_context')?.loseContext()
      }
    } catch {
      gpuOk = false
    }
  }
  return gpuOk
}

// Set once an effect proves too slow on this device, so we stop trying for this visit.
let tooSlow = false

type VantaEffect = { destroy: () => void; renderer?: { domElement: HTMLCanvasElement } }
type VantaFactory = (opts: Record<string, unknown>) => VantaEffect

// Vanta's dist files are UMD/CommonJS; depending on the bundler the factory sits at .default or .default.default.
type VantaModule = { default: VantaFactory | { default: VantaFactory } }
const factoryOf = (m: VantaModule): VantaFactory => (typeof m.default === 'function' ? m.default : m.default.default)

const LOADERS: Record<Exclude<Scene['effect'], 'none'>, () => Promise<VantaModule>> = {
  net: () => import('vanta/dist/vanta.net.min'),
  waves: () => import('vanta/dist/vanta.waves.min'),
  cells: () => import('vanta/dist/vanta.cells.min'),
}

function useWideEnough() {
  const [wide, setWide] = useState(() => window.innerWidth >= MIN_WIDTH)
  useEffect(() => {
    let t = 0
    const onResize = () => {
      clearTimeout(t)
      t = window.setTimeout(() => setWide(window.innerWidth >= MIN_WIDTH), 250)
    }
    window.addEventListener('resize', onResize)
    return () => (clearTimeout(t), window.removeEventListener('resize', onResize))
  }, [])
  return wide
}

export function Backdrop({ scene }: { scene: Scene }) {
  const el = useRef<HTMLDivElement>(null)
  const motion = useSettings((s) => s.motion)
  const enabled = useSettings((s) => s.animatedBg)
  const wide = useWideEnough()
  const [, force] = useState(0)

  const run = scene.effect !== 'none' && enabled && !motionReduced(motion) && wide && !tooSlow && deviceCanAnimate()

  useEffect(() => {
    if (!run || !el.current || scene.effect === 'none') return
    let effect: VantaEffect | null = null
    let cancelled = false
    let raf = 0
    const host = el.current

    void (async () => {
      try {
        const [THREE, mod] = await Promise.all([import('three'), LOADERS[scene.effect as Exclude<Scene['effect'], 'none'>]()])
        if (cancelled) return
        const dpr = window.devicePixelRatio || 1
        effect = factoryOf(mod)({
          el: host,
          // NET still reads THREE.VertexColors, which modern three.js replaced with a boolean.
          THREE: { ...THREE, VertexColors: true },
          mouseControls: false,
          touchControls: false,
          gyroControls: false,
          minHeight: 200,
          minWidth: 200,
          // Vanta renders at devicePixelRatio / scale: 1x for line effects, ½x for the full-screen CELLS shader.
          scale: scene.effect === 'cells' ? dpr * 2 : dpr,
          scaleMobile: scene.effect === 'cells' ? dpr * 2 : dpr,
          ...scene.opts,
        })
        const canvas = effect.renderer?.domElement
        if (canvas) {
          canvas.style.opacity = '0'
          requestAnimationFrame(() => (canvas.style.opacity = '0.9'))
        }
        // Frame-rate watchdog: after a 1s warm-up (shader compile, page load), measure 2s.
        // Under 30fps means this computer is struggling, so fall back to the static background.
        let frames = 0
        let start = 0
        const t0 = performance.now()
        const tick = (now: number) => {
          if (now - t0 < 1000) return void (raf = requestAnimationFrame(tick))
          if (!start) start = now
          frames++
          const elapsed = now - start
          if (elapsed < 2000) return void (raf = requestAnimationFrame(tick))
          const fps = (frames * 1000) / elapsed
          if (fps < 30 && !document.hidden) {
            console.info(`[REDLINE] background animation running at ${fps.toFixed(0)}fps, switching to the static background.`)
            tooSlow = true
            effect?.destroy()
            effect = null
            force((n) => n + 1)
          }
        }
        raf = requestAnimationFrame(tick)
      } catch (err) {
        // WebGL or the module failed: the static background is already showing.
        console.info('[REDLINE] animated background unavailable, using static background.', err)
      }
    })()

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      effect?.destroy()
      effect = null
    }
  }, [run, scene])

  return <div ref={el} className="site-bg" style={{ ['--bg-base' as string]: scene.base, ['--bg-glow' as string]: scene.glow }} aria-hidden />
}
