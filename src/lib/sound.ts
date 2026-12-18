import { Howl, Howler } from 'howler'
import { useSettings } from '../store/settings'
import clickUrl from '../assets/sfx/click.wav'
import popUrl from '../assets/sfx/pop.wav'
import coinUrl from '../assets/sfx/coin.wav'
import hitUrl from '../assets/sfx/hit.wav'
import boomUrl from '../assets/sfx/boom.wav'
import winUrl from '../assets/sfx/win.wav'
import loseUrl from '../assets/sfx/lose.wav'
import boingUrl from '../assets/sfx/boing.wav'
import flapUrl from '../assets/sfx/flap.wav'
import tabUrl from '../assets/sfx/tab.wav'

/**
 * UI and game sound effects. Small 8-bit WAV files played through Howler, which handles
 * mobile/autoplay unlocking, overlapping playback and the global volume for us.
 * Files are created lazily on first play so they never block page load.
 */
const SOURCES = { click: clickUrl, pop: popUrl, coin: coinUrl, hit: hitUrl, boom: boomUrl, win: winUrl, lose: loseUrl, boing: boingUrl, flap: flapUrl, tab: tabUrl }
type SoundName = keyof typeof SOURCES
const cache: Partial<Record<SoundName, Howl>> = {}

function play(name: SoundName, rate = 1) {
  const { sound, volume } = useSettings.getState()
  if (!sound || typeof window === 'undefined') return
  Howler.volume(volume)
  const h = (cache[name] ??= new Howl({ src: [SOURCES[name]], format: ['wav'], volume: 0.7, pool: 6 }))
  const id = h.play()
  if (rate !== 1) h.rate(rate, id)
}

export const sfx = {
  click: () => play('click'),
  tab: () => play('tab'),
  pop: () => play('pop'),
  coin: () => play('coin'),
  hit: () => play('hit'),
  boom: () => play('boom'),
  win: () => play('win'),
  lose: () => play('lose'),
  boing: () => play('boing'),
  flap: () => play('flap'),
}

/* ---------- Pitched tones (Simon Zap needs exact notes, so these stay synthesized) ---------- */
function audio(): AudioContext | null {
  const { sound } = useSettings.getState()
  if (!sound || typeof window === 'undefined') return null
  try {
    // Prefer Howler's context so the page normally has just one AudioContext.
    const ac = Howler.ctx ?? (fallbackCtx ??= new AudioContext())
    if (ac.state === 'suspended') void ac.resume()
    return ac
  } catch {
    return null
  }
}
let fallbackCtx: AudioContext | null = null

export function tone(freq: number, duration = 0.12, type: OscillatorType = 'square', slideTo?: number, gain = 1) {
  const ac = audio()
  if (!ac) return
  const vol = useSettings.getState().volume * 0.18 * gain
  const osc = ac.createOscillator()
  const g = ac.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, ac.currentTime)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + duration)
  g.gain.setValueAtTime(vol, ac.currentTime)
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration)
  osc.connect(g).connect(ac.destination)
  osc.start()
  osc.stop(ac.currentTime + duration + 0.02)
}
