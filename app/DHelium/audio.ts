// Synthesized gentle garden wind-chime, soft breeze, and harp-like drop chords via Web Audio API.
// Zero external audio files, zero autoplay, respects user mute toggle cleanly.

const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5] as const

export class GardenAudio {
  private ctx: AudioContext | null = null
  private breezeGain: GainNode | null = null
  private enabled = false
  private noteIndex = 0

  public async toggle(): Promise<boolean> {
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtor) return false
      const ctx = new AudioCtor()
      this.ctx = ctx

      const length = ctx.sampleRate * 4
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1

      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true

      const filter = ctx.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = 480
      filter.Q.value = 0.72

      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.13
      const lfoDepth = ctx.createGain()
      lfoDepth.gain.value = 190
      lfo.connect(lfoDepth).connect(filter.frequency)

      const gain = ctx.createGain()
      gain.gain.value = 0.02
      this.breezeGain = gain

      source.connect(filter).connect(gain).connect(ctx.destination)
      source.start()
      lfo.start()
    }

    if (this.enabled) {
      this.enabled = false
      await this.ctx.suspend()
    } else {
      this.enabled = true
      await this.ctx.resume()
      this.playChord([523.25, 659.25, 783.99], 0.032)
    }
    return this.enabled
  }

  private playTone(freq: number, delaySec: number, volume: number, durationSec: number) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return
    const start = this.ctx.currentTime + delaySec
    const osc = this.ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, start)

    const shimmer = this.ctx.createOscillator()
    shimmer.type = 'triangle'
    shimmer.frequency.setValueAtTime(freq * 2, start)

    const env = this.ctx.createGain()
    env.gain.setValueAtTime(0.0001, start)
    env.gain.exponentialRampToValueAtTime(volume, start + 0.02)
    env.gain.exponentialRampToValueAtTime(0.0001, start + durationSec)

    const shimmerEnv = this.ctx.createGain()
    shimmerEnv.gain.setValueAtTime(0.0001, start)
    shimmerEnv.gain.exponentialRampToValueAtTime(volume * 0.16, start + 0.015)
    shimmerEnv.gain.exponentialRampToValueAtTime(0.0001, start + durationSec * 0.45)

    osc.connect(env).connect(this.ctx.destination)
    shimmer.connect(shimmerEnv).connect(this.ctx.destination)

    osc.start(start)
    shimmer.start(start)
    osc.stop(start + durationSec + 0.05)
    shimmer.stop(start + durationSec * 0.5)
  }

  public playChime(volume = 0.042) {
    const freq = PENTATONIC_HZ[this.noteIndex % PENTATONIC_HZ.length]
    this.noteIndex += 1
    this.playTone(freq, 0, volume, 1.15)
  }

  public playChord(notes: readonly number[], volume = 0.03) {
    notes.forEach((freq, i) => {
      this.playTone(freq, i * 0.065, volume * (1 - i * 0.12), 1.35)
    })
  }

  public playDropChord() {
    this.playChord([523.25, 659.25, 783.99, 1046.5], 0.03)
  }

  public playPrayerChord() {
    this.playChord([440.0, 587.33, 880.0], 0.032)
  }

  public suspendIfHidden(): boolean {
    if (document.hidden && this.ctx && this.enabled) {
      this.enabled = false
      void this.ctx.suspend()
      return true
    }
    return false
  }

  public dispose() {
    this.enabled = false
    if (this.breezeGain) {
      this.breezeGain.disconnect()
      this.breezeGain = null
    }
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
    }
  }
}
