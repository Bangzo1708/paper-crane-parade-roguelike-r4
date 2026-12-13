// Tiny WebAudio paper sounds: card flicks, thumps, chimes. No audio files —
// every sound is a short oscillator blip, created on first user gesture.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function blip(freq, dur, type = "triangle", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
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
  card() { blip(660, 0.09, "triangle", 0.08, 990); },
  chain(level) { blip(523 + level * 110, 0.16, "sine", 0.14); blip(784 + level * 110, 0.2, "sine", 0.1, null, 0.06); },
  hit() { blip(190, 0.14, "square", 0.1, 90); },
  bigHit() { blip(150, 0.25, "sawtooth", 0.13, 60); blip(880, 0.18, "triangle", 0.08, 440, 0.03); },
  block() { blip(320, 0.12, "sine", 0.12, 240); },
  hurt() { blip(240, 0.2, "sawtooth", 0.11, 130); },
  coin() { blip(1180, 0.09, "sine", 0.1); blip(1560, 0.14, "sine", 0.1, null, 0.07); },
  reward() { [523, 659, 784, 1046].forEach((f, i) => blip(f, 0.22, "triangle", 0.11, null, i * 0.09)); },
  death() { blip(420, 0.5, "triangle", 0.12, 110); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => blip(f, 0.34, "triangle", 0.12, null, i * 0.13)); },
  click() { blip(520, 0.06, "triangle", 0.06); },
  fanfare() { [392, 523, 659].forEach((f, i) => blip(f, 0.26, "square", 0.05, null, i * 0.1)); },
  select() { blip(740, 0.07, "sine", 0.07, 880); },
};

export function toggleMute() {
  muted = !muted;
  return muted;
}
export const isMuted = () => muted;
