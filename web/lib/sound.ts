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

export function playRip() {
  const a = ac(); if (!a) return;
  const len = a.sampleRate * 0.35;
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = a.createBufferSource(); src.buffer = buf;
  const f = a.createBiquadFilter(); f.type = 'bandpass';
  f.frequency.setValueAtTime(900, a.currentTime);
  f.frequency.exponentialRampToValueAtTime(2400, a.currentTime + 0.3);
  const g = a.createGain(); g.gain.value = 0.12;
  src.connect(f).connect(g).connect(a.destination);
  src.start();
}

export function playFlip() { tone(520, 0, 0.08, 0.03, 'triangle'); }

export function playHit(tier: number) {
  if (tier >= 5) { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.5, 0.07)); }
  else if (tier >= 3) { [659, 880, 1175].forEach((f, i) => tone(f, i * 0.08, 0.4, 0.06)); }
  else if (tier >= 2) { [587, 880].forEach((f, i) => tone(f, i * 0.07, 0.3, 0.05)); }
}
