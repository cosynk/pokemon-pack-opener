// Tiny WebAudio synth — no audio assets needed.
let ctx: AudioContext | null = null;
function ac(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, gain = 0.06, type: OscillatorType = 'sine') {
  const a = ac(); if (!a) return;
  const o = a.createOscillator(); const g = a.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, a.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + start + dur);
  o.connect(g).connect(a.destination);
  o.start(a.currentTime + start); o.stop(a.currentTime + start + dur);
}

let noiseBuf: AudioBuffer | null = null;
function noise(a: AudioContext): AudioBuffer {
  if (!noiseBuf) {
    noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

/** One short filtered-noise burst — a single foil crinkle crackle. */
function crackle(a: AudioContext, at: number, dur: number, freq: number, gain: number, q = 1.1) {
  const src = a.createBufferSource(); src.buffer = noise(a);
  src.playbackRate.value = 0.8 + Math.random() * 0.5;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
  const g = a.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(gain, at + dur * 0.25);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start(at, Math.random() * 1.5); src.stop(at + dur + 0.02);
}

/**
 * Realistic foil tearing: a sustained band-passed noise rip whose pitch
 * climbs as the seal gives way, layered with random crinkle crackles.
 * Plays across the rip and continues while the pack slides down.
 */
export function playTear(duration = 0.55) {
  const a = ac(); if (!a) return;
  const t = a.currentTime;
  const dur = Math.max(0.25, duration);
  // Main rip body
  const src = a.createBufferSource(); src.buffer = noise(a); src.loop = true;
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7;
  f.frequency.setValueAtTime(700, t);
  f.frequency.exponentialRampToValueAtTime(2600, t + dur * 0.45);
  f.frequency.exponentialRampToValueAtTime(1100, t + dur);
  const g = a.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.16, t + Math.min(0.04, dur * 0.1));
  g.gain.setValueAtTime(0.16, t + dur * 0.55);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(a.destination);
  src.start(t); src.stop(t + dur + 0.05);
  // Crinkle crackles scattered through the tear, thinning out at the end
  const count = Math.round(26 * dur);
  for (let i = 0; i < count; i++) {
    const at = t + Math.pow(Math.random(), 0.8) * dur;
    crackle(a, at, 0.03 + Math.random() * 0.07, 1400 + Math.random() * 3200, 0.05 + Math.random() * 0.09);
  }
  // Final foil snap as the seal separates
  crackle(a, t + dur * 0.42, Math.min(0.16, dur * 0.3), 3400, 0.14, 0.6);
}

export function playRip() { playTear(0.55); }

/** Soft whoosh of one card sliding out of the pack. */
export function playCardSlide() {
  const a = ac(); if (!a) return;
  const t = a.currentTime;
  const src = a.createBufferSource(); src.buffer = noise(a);
  const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
  f.frequency.setValueAtTime(650, t);
  f.frequency.exponentialRampToValueAtTime(1900, t + 0.1);
  const g = a.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.055, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  src.connect(f).connect(g).connect(a.destination);
  src.start(t, Math.random()); src.stop(t + 0.15);
  crackle(a, t + 0.02, 0.05, 2600 + Math.random() * 1400, 0.03);
}

export function playFlip() { tone(520, 0, 0.08, 0.03, 'triangle'); }

export function playHit(tier: number) {
  if (tier >= 5) { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.06, 0.38, 0.07)); }
  else if (tier >= 3) { [659, 880, 1175].forEach((f, i) => tone(f, i * 0.055, 0.3, 0.06)); }
  else if (tier >= 2) { [587, 880].forEach((f, i) => tone(f, i * 0.05, 0.22, 0.05)); }
}
