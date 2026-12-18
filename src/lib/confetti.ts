import { motionReduced, useSettings } from '../store/settings'

/** A short confetti pop for new high scores. Loaded on demand and skipped when motion is reduced. */
export async function celebrate(origin?: HTMLElement | null) {
  if (motionReduced(useSettings.getState().motion)) return
  const { default: confetti } = await import('canvas-confetti')
  const r = origin?.getBoundingClientRect()
  const x = r ? (r.left + r.width / 2) / window.innerWidth : 0.5
  const y = r ? (r.top + r.height * 0.3) / window.innerHeight : 0.4
  const colors = ['#d81f27', '#ffc21a', '#2f74c8', '#ffffff']
  confetti({ particleCount: 70, spread: 70, startVelocity: 38, origin: { x, y }, colors, ticks: 160, disableForReducedMotion: true })
  setTimeout(() => confetti({ particleCount: 40, spread: 110, startVelocity: 28, origin: { x, y }, colors, ticks: 140, disableForReducedMotion: true }), 180)
}
