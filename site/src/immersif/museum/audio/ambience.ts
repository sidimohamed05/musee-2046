import { heartbeatAt, HEARTBEAT_PERIOD_MS } from '../rooms/medicine/heartbeat'

/**
 * Synthesised museum ambience (no audio files): a soft room tone for the
 * stone halls and, inside Wing I, a slow heartbeat in time with the light
 * pulsing through the ribs. Off by default; enabled from the HUD.
 */

type RoomTone = 'hall' | 'medicine'

class Ambience {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private heartGain: GainNode | null = null
  private scheduler: number | null = null
  private nextBeat = 0
  private room: RoomTone = 'hall'

  start() {
    if (this.ctx) {
      void this.ctx.resume()
      this.fadeMaster(1)
      return
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    const ctx = new Ctor()
    this.ctx = ctx
    const master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
    this.master = master

    // Room tone: brown noise through a low-pass filter — the hush of a large space
    const length = ctx.sampleRate * 4
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let last = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.5
    }
    const noise = ctx.createBufferSource()
    noise.buffer = buffer
    noise.loop = true
    const lowpass = ctx.createBiquadFilter()
    lowpass.type = 'lowpass'
    lowpass.frequency.value = 380
    const noiseGain = ctx.createGain()
    noiseGain.gain.value = 0.09
    noise.connect(lowpass).connect(noiseGain).connect(master)
    noise.start()

    // A faint, slowly breathing drone (a fifth apart)
    for (const [freq, level] of [
      [55, 0.018],
      [82.4, 0.012],
    ] as const) {
      const osc = ctx.createOscillator()
      osc.frequency.value = freq
      const g = ctx.createGain()
      g.gain.value = level
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.05 + Math.random() * 0.04
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = level * 0.6
      lfo.connect(lfoGain).connect(g.gain)
      osc.connect(g).connect(master)
      osc.start()
      lfo.start()
    }

    const heartGain = ctx.createGain()
    heartGain.gain.value = 0
    heartGain.connect(master)
    this.heartGain = heartGain

    this.fadeMaster(1)
    this.scheduler = window.setInterval(() => this.schedule(), 60)
  }

  stop() {
    this.fadeMaster(0)
    if (this.ctx) {
      const ctx = this.ctx
      window.setTimeout(() => {
        if (this.master && this.master.gain.value < 0.01) void ctx.suspend()
      }, 1200)
    }
  }

  setRoom(room: RoomTone) {
    this.room = room
    if (!this.ctx || !this.heartGain) return
    const t = this.ctx.currentTime
    this.heartGain.gain.cancelScheduledValues(t)
    this.heartGain.gain.setTargetAtTime(room === 'medicine' ? 1 : 0, t, 0.8)
  }

  dispose() {
    if (this.scheduler !== null) window.clearInterval(this.scheduler)
    void this.ctx?.close()
    this.ctx = null
    this.master = null
    this.heartGain = null
  }

  private fadeMaster(to: number) {
    if (!this.ctx || !this.master) return
    const t = this.ctx.currentTime
    this.master.gain.cancelScheduledValues(t)
    this.master.gain.setTargetAtTime(to * 0.9, t, 0.6)
  }

  /** Schedule heartbeat thumps a little ahead, aligned with the visual pulse. */
  private schedule() {
    const ctx = this.ctx
    if (!ctx || !this.heartGain || this.room !== 'medicine') return
    const now = performance.now()
    if (this.nextBeat < now) {
      const cycle = Math.floor(now / HEARTBEAT_PERIOD_MS) + 1
      this.nextBeat = cycle * HEARTBEAT_PERIOD_MS
    }
    while (this.nextBeat < now + 250) {
      const at = ctx.currentTime + (this.nextBeat - now) / 1000
      this.thump(at, 1)
      this.thump(at + heartbeatAt.secondBeat, 0.7)
      this.nextBeat += HEARTBEAT_PERIOD_MS
    }
  }

  private thump(at: number, strength: number) {
    const ctx = this.ctx!
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(62, at)
    osc.frequency.exponentialRampToValueAtTime(38, at + 0.16)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(0.28 * strength, at + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.24)
    osc.connect(g).connect(this.heartGain!)
    osc.start(at)
    osc.stop(at + 0.3)
  }
}

export const ambience = new Ambience()
