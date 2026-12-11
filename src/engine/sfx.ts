let sfxCtx: AudioContext | null = null;
let sfxNoise: AudioBuffer | null = null;

export type SfxKind =
  | 'slash'
  | 'hit'
  | 'crit'
  | 'deflect'
  | 'epic'
  | 'clear'
  | 'dash'
  | 'jump'
  | 'coin'
  | 'hurt'
  | 'ult'
  | 'break'
  | 'forge_ok'
  | 'forge_fail'
  | 'witch'
  | 'thunder'
  | 'click';

export function vibrate(pattern: number | number[], enabled = true): void {
  if (!enabled) return;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on browsers without haptics permission
  }
}

function ensureAudio(): AudioContext | null {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!sfxCtx) {
    sfxCtx = new AC();
    const len = Math.floor(sfxCtx.sampleRate * 0.5);
    sfxNoise = sfxCtx.createBuffer(1, len, sfxCtx.sampleRate);
    const d = sfxNoise.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  }
  if (sfxCtx.state === 'suspended') {
    sfxCtx.resume().catch(() => {});
  }
  return sfxCtx;
}

export function playSfx(type: SfxKind, enabled = true): void {
  if (!enabled) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t0 = ac.currentTime;

  if (type === 'click') {
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, t0);
    osc.frequency.exponentialRampToValueAtTime(920, t0 + 0.04);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.05, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.06);
  } else if (type === 'slash' && sfxNoise) {
    const src = ac.createBufferSource();
    src.buffer = sfxNoise;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2800, t0);
    bp.frequency.exponentialRampToValueAtTime(520, t0 + 0.11);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.14, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.12);
    src.connect(bp).connect(g).connect(ac.destination);
    src.start(t0, 0, 0.14);
  } else if (type === 'hit' || type === 'crit') {
    const osc = ac.createOscillator();
    osc.type = type === 'crit' ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(type === 'crit' ? 680 : 210, t0);
    osc.frequency.exponentialRampToValueAtTime(type === 'crit' ? 140 : 65, t0 + 0.13);
    const g = ac.createGain();
    g.gain.setValueAtTime(type === 'crit' ? 0.16 : 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.15);
  } else if (type === 'deflect' || type === 'epic' || type === 'clear' || type === 'forge_ok') {
    const freqs =
      type === 'epic' || type === 'forge_ok'
        ? [523, 659, 784, 1046, 1318]
        : type === 'clear'
        ? [440, 554, 659, 880]
        : [1180, 1820];
    freqs.forEach((f, idx) => {
      const osc = ac.createOscillator();
      osc.type = type === 'forge_ok' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t0 + idx * 0.055);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.11, t0 + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + idx * 0.055 + 0.30);
      osc.connect(g).connect(ac.destination);
      osc.start(t0 + idx * 0.055);
      osc.stop(t0 + idx * 0.055 + 0.32);
    });
  } else if (type === 'forge_fail') {
    [220, 165, 110].forEach((f, idx) => {
      const osc = ac.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t0 + idx * 0.07);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.10, t0 + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + idx * 0.07 + 0.22);
      osc.connect(g).connect(ac.destination);
      osc.start(t0 + idx * 0.07);
      osc.stop(t0 + idx * 0.07 + 0.24);
    });
  } else if (type === 'dash' && sfxNoise) {
    const src = ac.createBufferSource();
    src.buffer = sfxNoise;
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1400;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.10, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.10);
    src.connect(hp).connect(g).connect(ac.destination);
    src.start(t0, 0, 0.12);
  } else if (type === 'jump' || type === 'coin') {
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(type === 'coin' ? 980 : 220, t0);
    osc.frequency.exponentialRampToValueAtTime(type === 'coin' ? 1480 : 480, t0 + 0.09);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.07, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.11);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.12);
  } else if (type === 'hurt') {
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t0);
    osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.20);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.18, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
    osc.connect(g).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.24);
  } else if (type === 'ult' || type === 'break') {
    [180, 360, 540, 720].forEach((f, i) => {
      const osc = ac.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, t0 + i * 0.03);
      osc.frequency.exponentialRampToValueAtTime(f * 1.45, t0 + 0.45);
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.08, t0 + i * 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.5);
      osc.connect(lp).connect(g).connect(ac.destination);
      osc.start(t0 + i * 0.03);
      osc.stop(t0 + 0.52);
    });
  } else if (type === 'witch') {
    // Crystalline reverse-shimmer time-slow chime (Bayonetta / Honkai inspired)
    [1318, 987, 784, 587, 440].forEach((f, idx) => {
      const osc = ac.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t0 + idx * 0.028);
      osc.frequency.exponentialRampToValueAtTime(f * 0.52, t0 + idx * 0.028 + 0.36);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.09, t0 + idx * 0.028);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + idx * 0.028 + 0.38);
      osc.connect(g).connect(ac.destination);
      osc.start(t0 + idx * 0.028);
      osc.stop(t0 + idx * 0.028 + 0.4);
    });
  } else if (type === 'thunder') {
    if (sfxNoise) {
      const src = ac.createBufferSource();
      src.buffer = sfxNoise;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3400, t0);
      bp.frequency.exponentialRampToValueAtTime(420, t0 + 0.16);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.15, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
      src.connect(bp).connect(g).connect(ac.destination);
      src.start(t0, 0, 0.2);
    }
    const osc = ac.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(920, t0);
    osc.frequency.exponentialRampToValueAtTime(110, t0 + 0.14);
    const g2 = ac.createGain();
    g2.gain.setValueAtTime(0.09, t0);
    g2.gain.exponentialRampToValueAtTime(0.001, t0 + 0.15);
    osc.connect(g2).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.16);
  }
}
