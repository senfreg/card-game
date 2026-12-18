// sound.js — tiny synthesized night-market sounds, no audio files.
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.12, type = 'sine', gain = 0.06, when = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime + when;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  toggleMute() { muted = !muted; return muted; },
  isMuted: () => muted,
  deal() { tone(520, 0.07, 'triangle', 0.04); tone(660, 0.07, 'triangle', 0.035, 0.06); },
  play() { tone(740, 0.1, 'triangle', 0.06); tone(988, 0.12, 'sine', 0.05, 0.05); },
  shout() { tone(880, 0.09, 'square', 0.03); tone(1175, 0.14, 'square', 0.03, 0.08); },
  dice() { [300, 420, 560].forEach((f, i) => tone(f, 0.06, 'square', 0.025, i * 0.09)); },
  hit() { [784, 988, 1319].forEach((f, i) => tone(f, 0.16, 'sine', 0.06, i * 0.09)); },
  miss() { tone(220, 0.2, 'sawtooth', 0.03); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.28, 'triangle', 0.07, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'triangle', 0.06, i * 0.16)); },
};
