export interface SanctuaryAudio {
  readonly isActive: () => boolean
  readonly toggle: () => Promise<boolean>
  readonly playBasketChime: (isNight: boolean) => void
  readonly playNoteLaunch: () => void
  readonly playLambPop: () => void
  readonly playMemoryTurn: () => void
  readonly playWaterSplash: () => void
  readonly playLanternBell: () => void
  readonly dispose: () => void
}

// Warm pentatonic music-box pitches (C5 major pentatonic + octaves)
const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66] as const
const NIGHT_HARP_HZ = [392.0, 493.88, 587.33, 739.99, 880.0, 987.77] as const

export function createSanctuaryAudio(): SanctuaryAudio {
  let ctx: AudioContext | null = null
  let masterGain: GainNode | null = null
  let waterGain: GainNode | null = null
  let ambientTimer: number | null = null
  let active = false
  let stepIdx = 0

  function ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!ctx) {
      const AudioCtor =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtor) return null
      ctx = new AudioCtor()
      masterGain = ctx.createGain()
      masterGain.gain.value = 0.0001
      masterGain.connect(ctx.destination)

      // Gentle filtered crystal-stream / lagoon breeze noise bed
      const length = ctx.sampleRate * 3
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      let lastOut = 0
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1
        lastOut = (lastOut + 0.03 * white) / 1.03
        data[i] = lastOut * 2.4
      }

      const noise = ctx.createBufferSource()
      noise.buffer = buffer
      noise.loop = true

      const bandpass = ctx.createBiquadFilter()
      bandpass.type = 'bandpass'
      bandpass.frequency.value = 640
      bandpass.Q.value = 0.72

      waterGain = ctx.createGain()
      waterGain.gain.value = 0.055

      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.12
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = 0.02
      lfo.connect(lfoGain).connect(waterGain.gain)

      noise.connect(bandpass).connect(waterGain).connect(masterGain)
      lfo.start()
      noise.start()

      // Soft periodic celesta / music-box note
      ambientTimer = window.setInterval(() => {
        if (!active || !ctx || ctx.state !== 'running') return
        const freq = PENTATONIC_HZ[stepIdx % PENTATONIC_HZ.length]
        stepIdx += 1
        playPluck(freq, 0.024, 2.3, 'sine')
      }, 4200)
    }
    return ctx
  }

  function playPluck(freq: number, peakGain: number, durationSec: number, wave: OscillatorType = 'triangle') {
    if (!active || !ctx || !masterGain || ctx.state !== 'running') return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const overtone = ctx.createOscillator()
    const env = ctx.createGain()
    const overGain = ctx.createGain()

    osc.type = wave
    osc.frequency.setValueAtTime(freq, now)

    overtone.type = 'sine'
    overtone.frequency.setValueAtTime(freq * 2, now)
    overGain.gain.value = 0.24

    env.gain.setValueAtTime(0.0001, now)
    env.gain.exponentialRampToValueAtTime(peakGain, now + 0.018)
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec)

    osc.connect(env)
    overtone.connect(overGain).connect(env)
    env.connect(masterGain)

    osc.start(now)
    overtone.start(now)
    osc.stop(now + durationSec + 0.04)
    overtone.stop(now + durationSec + 0.04)
  }

  const handleVisibility = () => {
    if (document.hidden && ctx && active) {
      void ctx.suspend()
    } else if (!document.hidden && ctx && active) {
      void ctx.resume()
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibility)
  }

  return {
    isActive: () => active,
    async toggle() {
      const audioCtx = ensureContext()
      if (!audioCtx || !masterGain) return false
      if (active) {
        active = false
        masterGain.gain.cancelScheduledValues(audioCtx.currentTime)
        masterGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.14)
        await audioCtx.suspend()
        return false
      }
      await audioCtx.resume()
      active = true
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime)
      masterGain.gain.setTargetAtTime(0.85, audioCtx.currentTime, 0.22)
      playPluck(523.25, 0.05, 1.8, 'sine')
      window.setTimeout(() => playPluck(659.25, 0.042, 1.8, 'sine'), 120)
      window.setTimeout(() => playPluck(783.99, 0.038, 2.0, 'sine'), 250)
      return true
    },
    playBasketChime(isNight: boolean) {
      if (!active) return
      const scale = isNight ? NIGHT_HARP_HZ : PENTATONIC_HZ
      const base = scale[stepIdx % scale.length]
      const next = scale[(stepIdx + 2) % scale.length]
      stepIdx += 1
      playPluck(base, 0.085, 1.9, 'triangle')
      window.setTimeout(() => playPluck(next, 0.06, 2.1, 'sine'), 85)
    },
    playNoteLaunch() {
      if (!active) return
      playPluck(587.33, 0.07, 1.5, 'sine')
      window.setTimeout(() => playPluck(783.99, 0.065, 1.6, 'sine'), 110)
      window.setTimeout(() => playPluck(1046.5, 0.055, 2.2, 'triangle'), 230)
    },
    playLambPop() {
      if (!active) return
      playPluck(659.25, 0.06, 0.9, 'sine')
      window.setTimeout(() => playPluck(880.0, 0.05, 1.1, 'sine'), 75)
    },
    playMemoryTurn() {
      if (!active) return
      playPluck(523.25, 0.05, 1.3, 'triangle')
      window.setTimeout(() => playPluck(783.99, 0.04, 1.4, 'sine'), 90)
    },
    playWaterSplash() {
      if (!active) return
      const notes = [659.25, 783.99, 987.77, 1174.66]
      notes.forEach((hz, idx) => {
        window.setTimeout(() => playPluck(hz, 0.042, 1.4, 'sine'), idx * 70)
      })
    },
    playLanternBell() {
      if (!active) return
      playPluck(392.0, 0.075, 2.8, 'sine')
      window.setTimeout(() => playPluck(587.33, 0.055, 2.6, 'sine'), 140)
    },
    dispose() {
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility)
      }
      if (ambientTimer !== null) {
        window.clearInterval(ambientTimer)
        ambientTimer = null
      }
      active = false
      void ctx?.close()
      ctx = null
      masterGain = null
      waterGain = null
    }
  }
}
