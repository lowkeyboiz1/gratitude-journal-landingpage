const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5] as const

export interface SkyBalloonAudio {
  readonly enable: () => Promise<boolean>
  readonly disable: () => void
  readonly isActive: () => boolean
  readonly playStarChime: (stepIndex: number) => void
  readonly playWishLantern: () => void
  readonly playPaperFlip: () => void
  readonly playLambChime: () => void
  readonly dispose: () => void
}

export const createSkyBalloonAudio = (): SkyBalloonAudio => {
  let ctx: AudioContext | null = null
  let masterGain: GainNode | null = null
  let windSource: AudioBufferSourceNode | null = null
  let windLfo: OscillatorNode | null = null
  let active = false
  let disposed = false

  const ensureContext = () => {
    if (disposed || typeof window === 'undefined') return null
    if (!ctx) {
      const AudioCtor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtor) return null
      ctx = new AudioCtor()

      masterGain = ctx.createGain()
      masterGain.gain.value = 0.0001
      masterGain.connect(ctx.destination)

      // Gentle high-altitude breeze (filtered noise modulated by slow LFO)
      const seconds = 4
      const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
      const channel = buffer.getChannelData(0)
      let prev = 0
      for (let i = 0; i < channel.length; i++) {
        const white = Math.random() * 2 - 1
        prev = prev * 0.92 + white * 0.08
        channel[i] = prev * 2.2
      }

      const noise = ctx.createBufferSource()
      noise.buffer = buffer
      noise.loop = true

      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = 390
      filter.Q.value = 0.65

      const windGain = ctx.createGain()
      windGain.gain.value = 0.14

      const lfo = ctx.createOscillator()
      lfo.type = 'sine'
      lfo.frequency.value = 0.11
      const lfoDepth = ctx.createGain()
      lfoDepth.gain.value = 110
      lfo.connect(lfoDepth).connect(filter.frequency)

      noise.connect(filter).connect(windGain).connect(masterGain)
      noise.start()
      lfo.start()

      windSource = noise
      windLfo = lfo
    }
    return ctx
  }

  const playTone = (freq: number, peak: number, duration: number, delay = 0, type: OscillatorType = 'sine') => {
    if (!active || !ctx || !masterGain || ctx.state !== 'running') return
    const now = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const harmonic = ctx.createOscillator()
    const env = ctx.createGain()

    osc.type = type
    osc.frequency.setValueAtTime(freq, now)

    harmonic.type = 'triangle'
    harmonic.frequency.setValueAtTime(freq * 2, now)

    const harmGain = ctx.createGain()
    harmGain.gain.value = 0.16

    env.gain.setValueAtTime(0.0001, now)
    env.gain.linearRampToValueAtTime(peak, now + 0.025)
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    osc.connect(env)
    harmonic.connect(harmGain).connect(env)
    env.connect(masterGain)

    osc.start(now)
    harmonic.start(now)
    osc.stop(now + duration + 0.06)
    harmonic.stop(now + duration + 0.06)
  }

  const handleVisibility = () => {
    if (document.hidden && active && ctx) {
      active = false
      void ctx.suspend()
    }
  }

  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibility)
  }

  return {
    enable: async () => {
      const audio = ensureContext()
      if (!audio || !masterGain) return false
      if (audio.state === 'suspended') {
        await audio.resume()
      }
      active = true
      const now = audio.currentTime
      masterGain.gain.cancelScheduledValues(now)
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now)
      masterGain.gain.exponentialRampToValueAtTime(0.75, now + 0.4)
      playTone(PENTATONIC_HZ[0], 0.08, 1.3, 0.05)
      playTone(PENTATONIC_HZ[2], 0.06, 1.5, 0.16)
      return true
    },
    disable: () => {
      active = false
      if (ctx && masterGain) {
        const now = ctx.currentTime
        masterGain.gain.cancelScheduledValues(now)
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now)
        masterGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25)
        window.setTimeout(() => {
          if (!active && ctx && ctx.state === 'running') {
            void ctx.suspend()
          }
        }, 280)
      }
    },
    isActive: () => active,
    playStarChime: (stepIndex: number) => {
      const baseFreq = PENTATONIC_HZ[Math.abs(stepIndex) % PENTATONIC_HZ.length]
      playTone(baseFreq, 0.12, 1.4, 0)
      playTone(baseFreq * 1.5, 0.06, 1.6, 0.09)
    },
    playWishLantern: () => {
      playTone(392.0, 0.1, 2.2, 0)
      playTone(587.33, 0.08, 2.4, 0.12)
      playTone(880.0, 0.05, 2.6, 0.26)
      // Soft burner puff
      if (!active || !ctx || !masterGain || ctx.state !== 'running') return
      const now = ctx.currentTime
      const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.55), ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.4
      const puff = ctx.createBufferSource()
      puff.buffer = buffer
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(320, now)
      filter.frequency.exponentialRampToValueAtTime(110, now + 0.5)
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(0.18, now + 0.06)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52)
      puff.connect(filter).connect(gain).connect(masterGain)
      puff.start(now)
    },
    playPaperFlip: () => {
      if (!active || !ctx || !masterGain || ctx.state !== 'running') return
      const now = ctx.currentTime
      const len = Math.floor(ctx.sampleRate * 0.14)
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
      const src = ctx.createBufferSource()
      src.buffer = buffer
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.setValueAtTime(1800, now)
      bp.Q.value = 1.6
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.linearRampToValueAtTime(0.08, now + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13)
      src.connect(bp).connect(gain).connect(masterGain)
      src.start(now)
      playTone(659.25, 0.035, 0.45, 0.02)
    },
    playLambChime: () => {
      playTone(783.99, 0.09, 0.55, 0)
      playTone(1046.5, 0.08, 0.75, 0.1)
    },
    dispose: () => {
      disposed = true
      active = false
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibility)
      }
      try {
        windSource?.stop()
        windLfo?.stop()
      } catch {
        // Already stopped
      }
      if (ctx) {
        void ctx.close()
        ctx = null
      }
      masterGain = null
      windSource = null
      windLfo = null
    }
  }
}
