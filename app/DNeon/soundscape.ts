import { SOUND_CUE, type SoundCue } from './constants'

// Synthesized soft garden wind bed + gentle warm pentatonic chimes (zero network requests).
class GardenSoundscape {
  private ctx: AudioContext | null = null
  private enabled = false

  private ensureContext() {
    if (this.ctx) return this.ctx
    const ctx = new AudioContext()
    this.ctx = ctx

    const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let prev = 0
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1
      prev = (prev + 0.025 * white) / 1.025
      data[i] = prev * 2.1
    }

    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    noise.loop = true

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 390
    filter.Q.value = 0.72

    const gain = ctx.createGain()
    gain.gain.value = 0.072

    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.13
    const swell = ctx.createGain()
    swell.gain.value = 0.036
    lfo.connect(swell).connect(gain.gain)

    noise.connect(filter).connect(gain).connect(ctx.destination)
    lfo.start()
    noise.start()
    return ctx
  }

  async toggle(): Promise<boolean> {
    const ctx = this.ensureContext()
    if (this.enabled) {
      await ctx.suspend()
      this.enabled = false
    } else {
      await ctx.resume()
      this.enabled = true
      this.chime(SOUND_CUE.BASKET)
    }
    return this.enabled
  }

  async suspend() {
    if (this.ctx && this.enabled) {
      await this.ctx.suspend()
      this.enabled = false
    }
  }

  chime(cue: SoundCue) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return
    const ctx = this.ctx
    const now = ctx.currentTime
    const notesByCue: Record<SoundCue, readonly number[]> = {
      [SOUND_CUE.BASKET]: [523.25, 659.25, 783.99],
      [SOUND_CUE.SHUFFLE]: [587.33, 739.99],
      [SOUND_CUE.PRAYER]: [440, 554.37, 659.25, 880],
      [SOUND_CUE.FLIP]: [659.25, 523.25]
    }
    const notes = notesByCue[cue]
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.065)
      env.gain.setValueAtTime(0.0001, now + idx * 0.065)
      env.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.065 + 0.025)
      env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.72)
      osc.connect(env).connect(ctx.destination)
      osc.start(now + idx * 0.065)
      osc.stop(now + idx * 0.065 + 0.76)
    })
  }

  dispose() {
    this.enabled = false
    void this.ctx?.close()
    this.ctx = null
  }
}

export const soundscape = new GardenSoundscape()
