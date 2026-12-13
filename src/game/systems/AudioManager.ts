// Synthesised audio (Web Audio). Nothing starts before the first user gesture.
type Wave = OscillatorType;

class AudioManager {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfxBus!: GainNode;
  private musicBus!: GainNode;
  private noiseBuf: AudioBuffer | null = null;
  private sfxOn = true;
  private musicOn = true;
  private sfxVol = 0.8;
  private musicVol = 0.5;
  private timer: number | null = null;
  private nextTime = 0;
  private seq = 0;
  private wantMusic = false;
  private digT = 0;

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    try {
      this.ctx = new AC();
    } catch {
      return;
    }
    this.master = this.ctx.createGain();
    this.master.connect(this.ctx.destination);
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.connect(this.master);
    this.musicBus = this.ctx.createGain();
    this.musicBus.connect(this.master);
    this.applyVolumes();
    const len = this.ctx.sampleRate;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    if (this.wantMusic) this.startMusic();
  }

  configure(o: { sfx: boolean; music: boolean; sfxVolume: number; musicVolume: number }) {
    this.sfxOn = o.sfx;
    this.musicOn = o.music;
    this.sfxVol = o.sfxVolume;
    this.musicVol = o.musicVolume;
    this.applyVolumes();
    if (this.ctx && this.musicOn && this.wantMusic && this.timer === null) this.startMusic();
  }
  private applyVolumes() {
    if (!this.ctx) return;
    this.sfxBus.gain.value = this.sfxOn ? this.sfxVol : 0;
    this.musicBus.gain.value = this.musicOn ? this.musicVol * 0.45 : 0;
  }

  private tone(freq: number, dur: number, type: Wave = "sine", vol = 0.25, slideTo?: number, delay = 0, bus?: GainNode) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(bus ?? this.sfxBus);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  private noise(dur: number, vol = 0.2, freq = 1200, type: BiquadFilterType = "lowpass", delay = 0) {
    if (!this.ctx || !this.noiseBuf) return;
    const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource();
    s.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f);
    f.connect(g);
    g.connect(this.sfxBus);
    s.start(t);
    s.stop(t + dur + 0.05);
  }

  click() { this.tone(640, 0.07, "triangle", 0.16, 860); }
  confirm() { this.tone(520, 0.08, "triangle", 0.18); this.tone(780, 0.12, "triangle", 0.18, undefined, 0.07); }
  step() { this.noise(0.04, 0.04, 600); }
  /** scraping noise while digging, throttled by the caller's clock */
  dig(now: number) {
    if (now - this.digT < 0.22) return;
    this.digT = now;
    this.noise(0.16, 0.22, 2200 + Math.random() * 1200, "bandpass");
    this.tone(90 + Math.random() * 30, 0.1, "sine", 0.12);
  }
  pickup() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.12, "triangle", 0.2, undefined, i * 0.07)); }
  hide() { this.noise(0.25, 0.14, 900, "bandpass"); }
  alert() { this.tone(880, 0.16, "square", 0.12); this.tone(660, 0.16, "square", 0.12, undefined, 0.18); }
  warn() { this.tone(1200, 0.06, "square", 0.08); }
  busted() { this.tone(220, 0.5, "sawtooth", 0.25, 70); this.noise(0.4, 0.2, 700); this.tone(160, 0.6, "square", 0.15, 60, 0.15); }
  breakThrough() { this.noise(0.5, 0.25, 500); [196, 262, 330].forEach((f, i) => this.tone(f, 0.2, "triangle", 0.18, undefined, i * 0.1)); }
  win() { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.16, "square", 0.12, undefined, i * 0.1)); }

  // tense low pulse
  startMusic() {
    this.wantMusic = true;
    if (!this.ctx || !this.musicOn || this.timer !== null) return;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 50);
  }
  stopMusic() {
    this.wantMusic = false;
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }
  private schedule() {
    if (!this.ctx || !this.musicOn || this.ctx.state === "suspended") return;
    const spb = 60 / 96 / 2;
    const bass = [0, 0, 3, 0, 5, 3, 0, -2];
    const A1 = 55;
    while (this.nextTime < this.ctx.currentTime + 0.3) {
      const i = this.seq % 16;
      const delay = Math.max(0, this.nextTime - this.ctx.currentTime);
      if (i % 2 === 0) this.tone(A1 * Math.pow(2, bass[(i / 2) % bass.length] / 12), spb * 1.6, "sawtooth", 0.16, undefined, delay, this.musicBus);
      if (i === 6 || i === 14) this.tone(A1 * 8 * Math.pow(2, bass[i % 8] / 12), spb * 1.2, "triangle", 0.08, undefined, delay, this.musicBus);
      if (i % 4 === 2) this.tone(70, spb * 0.5, "sine", 0.3, 40, delay, this.musicBus);
      this.seq++;
      this.nextTime += spb;
    }
  }
}
export const audio = new AudioManager();
