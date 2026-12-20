import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeName = 'cream' | 'night' | 'comic'
export type MotionPref = 'system' | 'full' | 'reduced' | 'off'
export type UiScale = 'cozy' | 'comfy' | 'big'

export const ACCENTS = [
  { name: 'Teal', value: '#2fa69b', ink: '#041010' },
  { name: 'Bone', value: '#ece5dc', ink: '#070a0a' },
  { name: 'Red', value: '#d8443f', ink: '#ffffff' },
  { name: 'Ice', value: '#6aa8de', ink: '#06101c' },
  { name: 'Gold', value: '#d8b36a', ink: '#1a1206' },
  { name: 'Violet', value: '#9a7bd6', ink: '#0e0818' },
] as const

export interface SettingsState {
  displayName: string
  theme: ThemeName
  accent: string
  motion: MotionPref
  sound: boolean
  volume: number
  uiScale: UiScale
  showTicker: boolean
  showMascot: boolean
  /** Vanta.js animated page backgrounds (auto-skipped on low-power devices and reduced motion). */
  animatedBg: boolean
  openInNewTab: boolean
  youtubeApiKey: string
  set: (patch: Partial<Omit<SettingsState, 'set' | 'reset'>>) => void
  reset: () => void
}

const defaults = {
  displayName: 'Player 1',
  theme: 'cream' as ThemeName,
  accent: '#2fa69b',
  motion: 'system' as MotionPref,
  sound: true,
  volume: 0.5,
  uiScale: 'comfy' as UiScale,
  showTicker: true,
  showMascot: true,
  animatedBg: true,
  openInNewTab: true,
  youtubeApiKey: '',
}

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaults,
      set: (patch) => set(patch),
      reset: () => set(defaults),
    }),
    {
      name: 'redline.settings',
      version: 2,
      // v1 was the red 2004 site. reset the colour picks to the new ones, keep everything else
      migrate: (old, v) => {
        const s = (old ?? {}) as Partial<SettingsState>
        if (v < 2) return { ...s, accent: defaults.accent, theme: defaults.theme }
        return s as SettingsState
      },
    },
  ),
)

/** True when decorative motion should be skipped (respects the user setting and the OS setting). */
export function motionReduced(pref: MotionPref): boolean {
  if (pref === 'off' || pref === 'reduced') return true
  if (pref === 'full') return false
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

export function accentInk(accent: string): string {
  return ACCENTS.find((a) => a.value === accent)?.ink ?? '#ffffff'
}
