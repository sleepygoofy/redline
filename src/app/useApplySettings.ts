import { useEffect } from 'react'
import { gsap } from 'gsap'
import { accentInk, motionReduced, useSettings } from '../store/settings'

/* Root size drives every rem: a denser, early-2000s scale (Verdana reads well small). */
const SCALE = { cozy: '12px', comfy: '13px', big: '15px' } as const

/** Pushes theme, accent, motion and text-size settings onto <html>. */
export function useApplySettings() {
  const { theme, accent, motion, uiScale, showMascot } = useSettings()
  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.dataset.motion = motion
    root.dataset.mascot = showMascot ? 'on' : 'off'
    root.style.setProperty('--accent', accent)
    root.style.setProperty('--accent-ink', accentInk(accent))
    root.style.setProperty('--ui-scale', SCALE[uiScale])
    gsap.globalTimeline.timeScale(motionReduced(motion) ? 20 : 1)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'night' ? '#0b1026' : '#c8141c')
  }, [theme, accent, motion, uiScale, showMascot])
}
