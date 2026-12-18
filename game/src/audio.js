// Tiny synthesized sound effects (WebAudio, no audio files).
let ctx = null;

function ensureCtx() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export const sfx = {
  deal() { tone(520, 0.07, 'triangle', 0.05, 760); },
  play(chain = 1) { tone(440 + chain * 90, 0.12, 'triangle', 0.1, 660 + chain * 120); },
  hit() { tone(180, 0.16, 'sawtooth', 0.1, 70); },
  shield() { tone(320, 0.14, 'sine', 0.09, 480); },
  heal() { tone(523, 0.18, 'sine', 0.08); tone(784, 0.22, 'sine', 0.08, null, 0.09); },
  poison() { tone(300, 0.2, 'square', 0.05, 150); },
  surge() { tone(700, 0.1, 'triangle', 0.08, 1100); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.32, 'triangle', 0.09, null, i * 0.15)); },
};
