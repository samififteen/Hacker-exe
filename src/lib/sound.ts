/**
 * All audio is synthesised locally with WebAudio: no assets, no network.
 * The engine is lazily created on the first user gesture.
 */

let ctx: AudioContext | null = null
let lastKey = 0
let enabled = true

export function setSoundEnabled(value: boolean) {
  enabled = value
}

function context(): AudioContext | null {
  if (!enabled) return null
  if (typeof window === 'undefined') return null
  if (!ctx) {
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!Ctor) return null
      ctx = new Ctor()
    } catch {
      return null
    }
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(frequency: number, duration: number, type: OscillatorType, gainValue: number, sweepTo?: number) {
  const audio = context()
  if (!audio) return
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(frequency, audio.currentTime)
  if (sweepTo) osc.frequency.exponentialRampToValueAtTime(sweepTo, audio.currentTime + duration)
  gain.gain.setValueAtTime(0.0001, audio.currentTime)
  gain.gain.exponentialRampToValueAtTime(gainValue, audio.currentTime + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration)
  osc.connect(gain)
  gain.connect(audio.destination)
  osc.start()
  osc.stop(audio.currentTime + duration + 0.02)
}

export function playKey() {
  const now = performance.now()
  if (now - lastKey < 28) return
  lastKey = now
  tone(1400 + Math.random() * 260, 0.018, 'square', 0.012)
}

export function playEnter() {
  tone(620, 0.04, 'square', 0.02, 900)
}

export function playSuccess() {
  tone(660, 0.09, 'sine', 0.05)
  window.setTimeout(() => tone(990, 0.16, 'sine', 0.05), 90)
}

export function playError() {
  tone(180, 0.16, 'sawtooth', 0.035, 120)
}

export function playMission() {
  const notes = [523, 659, 784, 1046]
  notes.forEach((note, index) => {
    window.setTimeout(() => tone(note, 0.22, 'triangle', 0.045), index * 110)
  })
}

export function playUnlock() {
  tone(880, 0.1, 'triangle', 0.04)
  window.setTimeout(() => tone(1320, 0.2, 'triangle', 0.035), 80)
}
