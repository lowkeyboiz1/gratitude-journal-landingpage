// Synthesized Web Audio soundscape for Grati Memo Conservatory (zero external audio files).
const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5] as const

export interface ConservatoryAudio {
  readonly toggleAmbience: () => Promise<boolean>
  readonly isActive: () => boolean
  readonly playStarChime: (stepIndex?: number) => void
  readonly playWaterMist: () => void
  readonly playLanternRelease: () => void
  readonly playPaperTurn: () => void
  readonly playLambSoftNote: () => void
  readonly dispose: () => void
}

export function createConservatoryAudio(): ConservatoryAudio {
  let ctx: AudioContext | null = null
  let masterGain: GainNode | null = null
  let breezeGain: GainNode | null = null
  let chimeTimer: number | null = null
  let active = false
  let noteStep = 0

  function ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!ctx) {
      const AudioCtor =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtor) return null
      ctx = new AudioCtor()
      masterGain = ctx.createGain()
      masterGain.gain.value = 0.72
      masterGain.connect(ctx.destination)

      // Gentle filtered garden breeze noise bed.
      const bufferLen = ctx.sampleRate * 4
      const buf = ctx.createBuffer(1, bufferLen, ctx.sampleRate)
      const data = buf.getChannelData(0)
      let prev = 0
      for (let i = 0; i < bufferLen; i++) {
        const white = Math.random() * 2 - 1
        prev = (prev + 0.03 * white) / 1.03
        data[i] = prev * 2.2
      }
      const noise = ctx.createBufferSource()
      noise.buffer = buf
      noise.loop = true

      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = 460
      filter.Q.value = 0.75

      breezeGain = ctx.createGain()
      breezeGain.gain.value = 0.048

      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.12
      const lfoDepth = ctx.createGain()
      lfoDepth.gain.value = 0.018
      lfo.connect(lfoDepth).connect(breezeGain.gain)

      noise.connect(filter).connect(breezeGain).connect(masterGain)
      noise.start()
      lfo.start()
    }
    return ctx
  }

  function playBell(freq: number, volume: number, duration: number, delay = 0) {
    if (!active || !ctx || !masterGain || ctx.state !== 'running') return
    const now = ctx.currentTime + delay
    const osc = ctx.createOscillator()
    const overtone = ctx.createOscillator()
    const env = ctx.createGain()
    const overEnv = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now)
    overtone.type = 'triangle'
    overtone.frequency.setValueAtTime(freq * 2.0, now)

    env.gain.setValueAtTime(0.0001, now)
    env.gain.exponentialRampToValueAtTime(volume, now + 0.016)
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    overEnv.gain.setValueAtTime(0.0001, now)
    overEnv.gain.exponentialRampToValueAtTime(volume * 0.22, now + 0.012)
    overEnv.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.45)

    osc.connect(env).connect(masterGain)
    overtone.connect(overEnv).connect(masterGain)
    osc.start(now)
    overtone.start(now)
    osc.stop(now + duration + 0.05)
    overtone.stop(now + duration + 0.05)
  }

  function stopIdleTimer() {
    if (chimeTimer !== null) {
      window.clearInterval(chimeTimer)
      chimeTimer = null
    }
  }

  function startIdleTimer() {
    stopIdleTimer()
    chimeTimer = window.setInterval(() => {
      if (!active) return
      const freq = PENTATONIC_HZ[noteStep % PENTATONIC_HZ.length]
      noteStep += 1
      playBell(freq, 0.022, 2.6)
    }, 5200)
  }

  async function toggleAmbience(): Promise<boolean> {
    const audio = ensureContext()
    if (!audio) return false
    if (active) {
      active = false
      stopIdleTimer()
      await audio.suspend().catch(() => {})
      return false
    }
    await audio.resume().catch(() => {})
    active = true
    playBell(659.25, 0.04, 1.8)
    playBell(987.77, 0.028, 2.1, 0.14)
    startIdleTimer()
    return true
  }

  function playStarChime(stepIndex = 0) {
    if (!active) return
    const base = PENTATONIC_HZ[Math.abs(stepIndex) % 4]
    playBell(base, 0.068, 1.65, 0)
    playBell(base * 1.5, 0.042, 1.9, 0.09)
    playBell(base * 2.0, 0.026, 2.1, 0.19)
  }

  function playWaterMist() {
    if (!active) return
    playBell(783.99, 0.032, 0.7, 0)
    playBell(1046.5, 0.028, 0.85, 0.08)
    playBell(1174.66, 0.025, 1.1, 0.16)
    playBell(1318.5, 0.018, 1.25, 0.25)
  }

  function playLanternRelease() {
    if (!active) return
    playBell(392.0, 0.048, 2.8, 0)
    playBell(587.33, 0.038, 2.9, 0.16)
    playBell(783.99, 0.028, 3.2, 0.34)
  }

  function playPaperTurn() {
    if (!active || !ctx || !masterGain || ctx.state !== 'running') return
    const now = ctx.currentTime
    const len = Math.floor(ctx.sampleRate * 0.16)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI)
      data[i] = (Math.random() * 2 - 1) * env
    }
    const src = ctx.createBufferSource()
    src.buffer = buf
    const filter = ctx.createBiquadFilter()
    filter.type = 'highpass'
    filter.frequency.value = 1800
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.035, now)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
    src.connect(filter).connect(gain).connect(masterGain)
    src.start(now)
  }

  function playLambSoftNote() {
    if (!active) return
    playBell(880.0, 0.038, 0.9, 0)
    playBell(1046.5, 0.032, 1.1, 0.11)
  }

  function dispose() {
    active = false
    stopIdleTimer()
    if (ctx) {
      void ctx.close().catch(() => {})
      ctx = null
    }
    masterGain = null
    breezeGain = null
  }

  return {
    toggleAmbience,
    isActive: () => active,
    playStarChime,
    playWaterMist,
    playLanternRelease,
    playPaperTurn,
    playLambSoftNote,
    dispose
  }
}
