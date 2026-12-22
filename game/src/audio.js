// audio.js — tiny WebAudio synth: engine hum, bank chime, item pops. No files.
let ctx = null, engine = null, engineGain = null;

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = "sawtooth"; engine.frequency.value = 60;
    const filter = ctx.createBiquadFilter(); filter.type = "lowpass"; filter.frequency.value = 520;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
  } catch { ctx = null; }
}

export function engineSound(speedKmh, boosting) {
  if (!ctx || !engine) return;
  engine.frequency.setTargetAtTime(55 + speedKmh * 0.85 + (boosting ? 40 : 0), ctx.currentTime, 0.06);
  engineGain.gain.setTargetAtTime(speedKmh > 4 ? 0.035 : 0.012, ctx.currentTime, 0.1);
}

function blip(freq, dur, type = "sine", vol = 0.12, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + dur);
}

export const sfx = {
  pickup: () => { blip(880, 0.12, "triangle"); setTimeout(() => blip(1320, 0.14, "triangle"), 70); },
  bankFull: () => { blip(1046, 0.16, "sine", 0.14); setTimeout(() => blip(1568, 0.22, "sine", 0.14), 90); },
  spend: () => blip(320, 0.5, "sawtooth", 0.1, 900),
  spin: () => blip(700, 0.45, "square", 0.08, -520),
  item: () => blip(520, 0.16, "triangle", 0.12, 260),
  lap: () => { blip(784, 0.14, "triangle"); setTimeout(() => blip(1175, 0.2, "triangle"), 110); },
  go: () => blip(988, 0.4, "square", 0.1),
  finish: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.3, "triangle", 0.14), i * 140)),
};
