import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type ThemeName = 'cream' | 'night' | 'comic'
export type MotionPref = 'system' | 'full' | 'reduced' | 'off'
export type UiScale = 'cozy' | 'comfy' | 'big'

export const ACCENTS = [
  { name: 'Redline Red', value: '#e8202a', ink: '#ffffff' },
  { name: 'Cartoon Blue', value: '#2a7be4', ink: '#ffffff' },
  { name: 'Golden Ticket', value: '#ffc21a', ink: '#111111' },
  { name: 'Slime Green', value: '#3ccf8e', ink: '#111111' },
  { name: 'Bubblegum', value: '#ff7eb6', ink: '#111111' },
  { name: 'Grape Soda', value: '#8b5cf6', ink: '#ffffff' },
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
  accent: '#e8202a',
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
    { name: 'redline.settings', version: 1 },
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
