import { useEffect, useRef, type ReactNode } from 'react'
import { PlayIcon } from '../components/art/icons'

export const INK = '#111111'
export const PAL = {
  red: '#e8202a',
  gold: '#ffc21a',
  blue: '#2a7be4',
  cream: '#fff3d6',
  navy: '#14204a',
  mint: '#3ccf8e',
  pink: '#ff7eb6',
  sky: '#8fd3ff',
  purple: '#8b5cf6',
}

/** requestAnimationFrame loop with a delta in seconds (capped so tab-switches don't teleport things). */
export function useLoop(step: (dt: number) => void, running: boolean) {
  const stepRef = useRef(step)
  stepRef.current = step
  useEffect(() => {
    if (!running) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      stepRef.current(dt)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [running])
}

const BLOCK_SCROLL = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '])

function typingInField(e: KeyboardEvent) {
  const t = e.target as HTMLElement | null
  return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)
}

/** Live set of held keys (lower-cased). Arrow keys/space stop scrolling the page while a game is open. */
export function useHeldKeys(onPress?: (key: string, e: KeyboardEvent) => void) {
  const held = useRef(new Set<string>())
  const pressRef = useRef(onPress)
  pressRef.current = onPress
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (typingInField(e)) return
      if (BLOCK_SCROLL.has(e.key)) e.preventDefault()
      const k = e.key.toLowerCase()
      if (!held.current.has(k)) pressRef.current?.(k, e)
      held.current.add(k)
    }
    const up = (e: KeyboardEvent) => held.current.delete(e.key.toLowerCase())
    const blur = () => held.current.clear()
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [])
  return held
}

/** Swipe detection on an element; calls back with a direction. */
export function useSwipe(ref: React.RefObject<HTMLElement | null>, onSwipe: (dir: 'up' | 'down' | 'left' | 'right') => void) {
  const cb = useRef(onSwipe)
  cb.current = onSwipe
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let sx = 0
    let sy = 0
    const start = (e: TouchEvent) => {
      sx = e.touches[0].clientX
      sy = e.touches[0].clientY
    }
    const end = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - sx
      const dy = e.changedTouches[0].clientY - sy
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
      cb.current(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up')
    }
    el.addEventListener('touchstart', start, { passive: true })
    el.addEventListener('touchend', end, { passive: true })
    return () => {
      el.removeEventListener('touchstart', start)
      el.removeEventListener('touchend', end)
    }
  }, [ref])
}

/** Maps a pointer event to canvas coordinates. */
export function canvasPoint(canvas: HTMLCanvasElement, e: { clientX: number; clientY: number }) {
  const r = canvas.getBoundingClientRect()
  return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height }
}

export function Overlay({ title, children, action = 'PLAY', onAction, tone = 'gold' }: { title: string; children?: ReactNode; action?: string; onAction: () => void; tone?: 'gold' | 'red' }) {
  return (
    <div className="absolute inset-0 z-10 grid place-items-center bg-black/45 p-3">
      <div className="box w-full max-w-xs text-center text-[#222] shadow-[3px_3px_0_rgba(0,0,0,.5)]" style={{ background: '#fff' }}>
        <div className={`box-head justify-center ${tone === 'gold' ? 'gloss-red' : 'gloss-navy'}`}>
          <h2 className="font-display !text-[1.2rem] !font-normal">{title}</h2>
        </div>
        <div className="p-3">
          {children && <div className="text-[0.92rem] font-bold">{children}</div>}
          <button autoFocus className="btn-arcade btn-gold btn-lg mt-2.5" onClick={onAction}>
            <PlayIcon weight="fill" /> {action}
          </button>
        </div>
      </div>
    </div>
  )
}

export function Hud({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <div className="pointer-events-none absolute left-1.5 right-1.5 top-1.5 z-[5] flex justify-between gap-2">
      {items.map(([k, v]) => (
        <span key={k} className="border border-black bg-black/75 px-1.5 py-1 text-[#3fdc5a]">
          <span className="pixel-16">
            {k}: {v}
          </span>
        </span>
      ))}
    </div>
  )
}

/* ---------- canvas drawing helpers ---------- */
export function inkCircle(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, lw = 4) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = lw
  ctx.strokeStyle = INK
  ctx.stroke()
}

export function inkRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, r = 8, lw = 4) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = lw
  ctx.strokeStyle = INK
  ctx.stroke()
}

export function inkStar(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, rot = 0, lw = 3) {
  ctx.beginPath()
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr)
  }
  ctx.closePath()
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = lw
  ctx.strokeStyle = INK
  ctx.lineJoin = 'round'
  ctx.stroke()
}

export function eyes(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, lookX = 1, lookY = 0) {
  for (const dx of [-s, s]) {
    ctx.beginPath()
    ctx.ellipse(x + dx, y, s * 0.8, s, 0, 0, Math.PI * 2)
    ctx.fillStyle = '#fff'
    ctx.fill()
    ctx.lineWidth = 2
    ctx.strokeStyle = INK
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x + dx + lookX * s * 0.3, y + lookY * s * 0.3, s * 0.4, 0, Math.PI * 2)
    ctx.fillStyle = INK
    ctx.fill()
  }
}

/** Halftone dot backdrop. */
export function dots(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, gap = 18, r = 2) {
  ctx.fillStyle = color
  for (let y = gap / 2; y < h; y += gap)
    for (let x = ((y / gap) % 2) * (gap / 2) + gap / 2; x < w; x += gap) {
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
}

export function bigText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, fill = PAL.gold) {
  ctx.font = `${size}px "Luckiest Guy", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.lineWidth = size / 6
  ctx.strokeStyle = INK
  ctx.lineJoin = 'round'
  ctx.strokeText(text, x, y)
  ctx.fillStyle = fill
  ctx.fillText(text, x, y)
}
