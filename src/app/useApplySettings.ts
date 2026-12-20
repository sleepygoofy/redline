import { useEffect } from 'react'
import { gsap } from 'gsap'
import { accentInk, motionReduced, useSettings } from '../store/settings'

const SCALE = { cozy: '14px', comfy: '15px', big: '17px' } as const

// settings -> <html> attributes + css vars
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
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#050808')
  }, [theme, accent, motion, uiScale, showMascot])
}
