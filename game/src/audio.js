// Every sound is synthesised live with WebAudio — no files, no network.
// Water, wood, line and coin, built from oscillators and filtered noise.

let ctx = null;
let master = null;
let ambientStarted = false;

function ensure() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  } catch { return false; }
}

function tone(freq, dur, { type = 'sine', gain = 0.16, slide = null, delay = 0 } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, { gain = 0.14, freq = 900, q = 0.8, delay = 0, slide = null } = {}) {
  if (!ensure()) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.setValueAtTime(freq, t0); filter.Q.value = q;
  if (slide) filter.frequency.exponentialRampToValueAtTime(slide, t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// Gentle looping waves: slow-filtered noise, started on first interaction.
function startAmbient() {
  if (ambientStarted || !ensure()) return;
  ambientStarted = true;
  const len = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const g = ctx.createGain(); g.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start(); lfo.start();
}

const SOUNDS = {
  start() { startAmbient(); [392, 523, 659].forEach((f, i) => tone(f, 0.35, { type: 'triangle', delay: i * 0.09 })); },
  cast() { noise(0.45, { gain: 0.1, freq: 1600, slide: 500, q: 1.4 }); },
  splash() { noise(0.4, { gain: 0.18, freq: 750, slide: 240 }); tone(210, 0.18, { slide: 90, gain: 0.08 }); },
  nibble() { tone(880, 0.09, { type: 'triangle', gain: 0.07 }); },
  bite() { tone(1245, 0.16, { type: 'square', gain: 0.07 }); tone(1245, 0.16, { type: 'square', gain: 0.07, delay: 0.13 }); noise(0.25, { gain: 0.12, freq: 900, slide: 300 }); },
  hook() { tone(520, 0.2, { type: 'triangle', slide: 880 }); noise(0.3, { gain: 0.14, freq: 1000, slide: 350 }); },
  perfect() { [784, 988, 1319].forEach((f, i) => tone(f, 0.3, { type: 'triangle', delay: i * 0.07, gain: 0.14 })); },
  click() { noise(0.03, { gain: 0.05, freq: 2400, q: 3 }); },
  run() { noise(0.5, { gain: 0.1, freq: 600, slide: 1400, q: 2 }); },
  snap() { noise(0.12, { gain: 0.2, freq: 3000, q: 1 }); tone(180, 0.4, { slide: 60, gain: 0.12 }); },
  escape() { tone(440, 0.45, { type: 'triangle', slide: 220, gain: 0.1 }); noise(0.4, { gain: 0.08, freq: 700, slide: 250 }); },
  whiff() { noise(0.22, { gain: 0.07, freq: 1400, slide: 700, q: 1.6 }); },
  catch() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.42, { type: 'triangle', delay: i * 0.1, gain: 0.15 })); noise(0.5, { gain: 0.1, freq: 800, slide: 300 }); },
  coin() { tone(1568, 0.18, { type: 'square', gain: 0.05 }); tone(2093, 0.3, { type: 'square', gain: 0.05, delay: 0.08 }); },
  release() { tone(659, 0.4, { type: 'triangle', slide: 988, gain: 0.1 }); noise(0.35, { gain: 0.08, freq: 700, slide: 280 }); },
  buy() { tone(1047, 0.16, { type: 'triangle' }); tone(1568, 0.28, { type: 'triangle', delay: 0.09 }); },
  deny() { tone(196, 0.22, { type: 'square', gain: 0.06 }); },
  bait() { tone(740, 0.12, { type: 'triangle', gain: 0.08 }); },
  spot() { noise(0.6, { gain: 0.08, freq: 500, slide: 900 }); tone(440, 0.3, { type: 'triangle', gain: 0.08, delay: 0.1 }); },
  reel() { noise(0.3, { gain: 0.06, freq: 1800, slide: 900, q: 2 }); },
  fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.5, { type: 'triangle', delay: i * 0.14, gain: 0.15 })); },
  dayend() { [659, 523, 440, 392].forEach((f, i) => tone(f, 0.55, { type: 'triangle', delay: i * 0.17, gain: 0.12 })); },
};

export function playEvents(world) {
  const events = world.events.splice(0, world.events.length);
  if (world.muted) return;
  for (const name of events) SOUNDS[name]?.();
}

export function unlockAudio() { ensure(); startAmbient(); }
