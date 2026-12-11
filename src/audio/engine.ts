/** Shared Web Audio graph: master → (sfx, music). Created lazily on the first user gesture. */
export class AudioEngine {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  sfx: GainNode | null = null;
  music: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private _muted = false;
  private musicVol = 1;
  private sfxVol = 1;
  private ducked = false;

  /** Call from a user gesture (click, key, tap): browsers block audio until then. */
  unlock(): void {
    if (!this.ctx) {
      try {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new Ctor();
        this.master = this.ctx.createGain();
        this.sfx = this.ctx.createGain();
        this.music = this.ctx.createGain();
        this.sfx.gain.value = 0.7 * this.sfxVol;
        this.music.gain.value = this.musicGain();
        this.sfx.connect(this.master);
        this.music.connect(this.master);
        this.master.connect(this.ctx.destination);
        this.master.gain.value = this._muted ? 0 : 1;
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {});
  }

  /** Volume multipliers from settings, 0–1. */
  setVolumes(music: number, sfx: number): void {
    this.musicVol = music;
    this.sfxVol = sfx;
    if (!this.ctx) return;
    this.music?.gain.setTargetAtTime(this.musicGain(), this.ctx.currentTime, 0.02);
    this.sfx?.gain.setTargetAtTime(0.7 * sfx, this.ctx.currentTime, 0.02);
  }

  /** Turns the music down (pause menu) or back up. */
  duck(on: boolean): void {
    this.ducked = on;
    this.setVolumes(this.musicVol, this.sfxVol);
  }

  private musicGain(): number {
    return 0.32 * this.musicVol * (this.ducked ? 0.3 : 1);
  }

  get muted(): boolean {
    return this._muted;
  }

  set muted(v: boolean) {
    this._muted = v;
    if (this.master && this.ctx)
      this.master.gain.setTargetAtTime(v ? 0 : 1, this.ctx.currentTime, 0.02);
  }

  get ready(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  noiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.noise) {
      this.noise = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
      const d = this.noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.noise;
  }

  /** One oscillator note with a quick decay envelope. */
  tone(
    out: GainNode | null,
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    at: number,
    slide = 0,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !out) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), at + dur);
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g);
    g.connect(out);
    o.start(at);
    o.stop(at + dur + 0.02);
  }

  /** Filtered noise burst, for explosions, snares and hi-hats. */
  hiss(
    out: GainNode | null,
    dur: number,
    vol: number,
    freq: number,
    at: number,
    type: BiquadFilterType = 'lowpass',
  ): void {
    const ctx = this.ctx;
    const buf = this.noiseBuffer();
    if (!ctx || !out || !buf) return;
    const n = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    n.buffer = buf;
    f.type = type;
    f.frequency.setValueAtTime(freq, at);
    if (type === 'lowpass') f.frequency.exponentialRampToValueAtTime(80, at + dur);
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    n.connect(f);
    f.connect(g);
    g.connect(out);
    n.start(at);
    n.stop(at + dur);
  }
}
