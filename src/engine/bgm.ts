export type BgmMode = 'off' | 'hub' | 'combat' | 'boss' | 'boss_p2';

const MIDI_TO_HZ = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

// Dark-Anime / DNF Cyber-Gothic scale patterns (D minor / Phrygian)
const HUB_ARP = [50, 57, 62, 65, 64, 62, 57, 53, 46, 53, 58, 62, 60, 58, 53, 57];
const COMBAT_BASS = [38, 38, 45, 38, 41, 38, 43, 41, 34, 34, 41, 34, 36, 36, 43, 40];
const COMBAT_LEAD = [62, 0, 65, 64, 62, 0, 69, 65, 67, 0, 65, 64, 62, 60, 57, 0];
const BOSS_BASS = [38, 38, 39, 38, 45, 38, 43, 39, 34, 34, 36, 34, 38, 39, 41, 43];
const BOSS_LEAD = [62, 65, 69, 70, 69, 65, 64, 62, 70, 69, 67, 65, 64, 65, 67, 69];

class BgmController {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private mode: BgmMode = 'off';
  private enabled = true;
  private timer: number | null = null;
  private step = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    if (!this.ctx) {
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.14;
      this.masterGain.connect(this.ctx.destination);

      const len = Math.floor(this.ctx.sampleRate * 0.25);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  unlock(): void {
    const ac = this.ensureContext();
    if (ac && ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
    if (this.enabled && this.mode !== 'off' && this.timer === null) {
      this.startLoop();
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stopLoop();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06);
      }
    } else {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.14, this.ctx.currentTime, 0.08);
      }
      if (this.mode !== 'off') {
        this.unlock();
        this.startLoop();
      }
    }
  }

  setMode(mode: BgmMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.step = 0;
    this.stopLoop();
    if (mode !== 'off' && this.enabled) {
      this.startLoop();
    }
  }

  private stopLoop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
  }

  private startLoop(): void {
    this.stopLoop();
    if (!this.enabled || this.mode === 'off') return;
    const stepMs =
      this.mode === 'hub'
        ? 290
        : this.mode === 'combat'
        ? 114
        : this.mode === 'boss'
        ? 102
        : 92;

    this.timer = window.setInterval(() => this.tick(), stepMs);
  }

  private playTone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    cutoff = 1600,
    detune = 0
  ): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (detune) osc.detune.setValueAtTime(detune, t0);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(220, cutoff * 0.35), t0 + dur);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    osc.connect(filter).connect(g).connect(this.masterGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private playPerc(kind: 'kick' | 'hat' | 'snare', vol = 0.25): void {
    if (!this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const t0 = this.ctx.currentTime;
    if (kind === 'kick') {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(128, t0);
      osc.frequency.exponentialRampToValueAtTime(38, t0 + 0.11);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
      osc.connect(g).connect(this.masterGain);
      osc.start(t0);
      osc.stop(t0 + 0.14);
    } else if (this.noiseBuf) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = kind === 'hat' ? 'highpass' : 'bandpass';
      filt.frequency.value = kind === 'hat' ? 6800 : 1500;
      const dur = kind === 'hat' ? 0.045 : 0.11;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol * (kind === 'hat' ? 0.45 : 0.72), t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt).connect(g).connect(this.masterGain);
      src.start(t0, 0, dur + 0.01);
    }
  }

  private tick(): void {
    if (!this.enabled || this.mode === 'off') return;
    if (!this.ctx || this.ctx.state !== 'running') return;
    const s = this.step % 16;
    const bar = Math.floor(this.step / 16) % 4;
    this.step++;

    if (this.mode === 'hub') {
      // Atmospheric cathedral cyber-gothic arpeggio + deep pad
      const n = HUB_ARP[s];
      this.playTone(MIDI_TO_HZ(n), 0.52, 'triangle', 0.16, 1200);
      if (s % 8 === 0) {
        const root = s === 0 ? 38 : 34;
        this.playTone(MIDI_TO_HZ(root), 1.8, 'sawtooth', 0.12, 420);
        this.playTone(MIDI_TO_HZ(root + 7), 1.6, 'sine', 0.08, 680);
      }
      return;
    }

    if (this.mode === 'combat') {
      // 132 BPM Dark-Cyber Action Groove
      const bass = COMBAT_BASS[s];
      this.playTone(MIDI_TO_HZ(bass), 0.14, 'sawtooth', 0.24, 680);
      if (s % 4 === 0) this.playPerc('kick', 0.34);
      if (s % 4 === 2) this.playPerc('hat', 0.18);
      if (s === 4 || s === 12) this.playPerc('snare', 0.22);

      const lead = COMBAT_LEAD[s];
      if (lead > 0 && bar >= 1) {
        this.playTone(MIDI_TO_HZ(lead + (bar === 3 ? 12 : 0)), 0.18, 'square', 0.09, 1750, 4);
      }
      return;
    }

    // Boss & Boss Phase II (Urgent Symphonic Cyber Metal)
    const isP2 = this.mode === 'boss_p2';
    const bass = BOSS_BASS[s];
    this.playTone(MIDI_TO_HZ(bass), 0.12, 'sawtooth', isP2 ? 0.30 : 0.25, isP2 ? 1050 : 820);
    if (isP2 || s % 2 === 0) {
      if (s % 4 === 0 || (isP2 && s % 4 === 3)) this.playPerc('kick', 0.38);
    }
    if (s === 4 || s === 12) this.playPerc('snare', 0.28);
    this.playPerc('hat', isP2 ? 0.22 : 0.14);

    const lead = BOSS_LEAD[s];
    this.playTone(
      MIDI_TO_HZ(lead + (isP2 ? 12 : 0)),
      0.13,
      isP2 ? 'sawtooth' : 'square',
      isP2 ? 0.13 : 0.10,
      isP2 ? 2600 : 1900,
      isP2 ? 7 : 0
    );
    if (s % 4 === 0) {
      // Dramatic gothic choir-organ fifth stab
      this.playTone(MIDI_TO_HZ(50), 0.38, 'triangle', 0.14, 900);
      this.playTone(MIDI_TO_HZ(57), 0.38, 'triangle', 0.10, 900);
    }
  }
}

export const bgmPlayer = new BgmController();
