// audio.js — all sound is synthesized locally with WebAudio, no files.
// Engine hum follows speed, wind follows speed, drift scrapes, the
// countdown beeps, and the finish plays a short fanfare. M toggles mute.

export function makeAudio() {
  return {
    ctx: null,
    master: null,
    engine: null,
    engineGain: null,
    wind: null,
    windGain: null,
    muted: false,
    started: false,
  };
}

// Must be called from a user gesture (or a first keypress) — browsers
// block audio before that. Safe to call repeatedly; starts once.
export function ensureAudio(a) {
  if (a.started) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    a.ctx = new Ctx();
    a.master = a.ctx.createGain();
    a.master.gain.value = a.muted ? 0 : 0.5;
    a.master.connect(a.ctx.destination);
    // Engine: two detuned sawtooth oscillators through a lowpass.
    a.engine = a.ctx.createOscillator();
    a.engine.type = 'sawtooth';
    a.engine.frequency.value = 70;
    const engine2 = a.ctx.createOscillator();
    engine2.type = 'square';
    engine2.frequency.value = 35;
    a.engineGain = a.ctx.createGain();
    a.engineGain.gain.value = 0.0;
    const lp = a.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    a.engine.connect(lp);
    engine2.connect(lp);
    lp.connect(a.engineGain);
    a.engineGain.connect(a.master);
    a.engine.start();
    engine2.start();
    a.engine2 = engine2;
    // Wind: looped filtered noise, gain follows speed.
    const len = a.ctx.sampleRate * 1;
    const buf = a.ctx.createBuffer(1, len, a.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    a.wind = a.ctx.createBufferSource();
    a.wind.buffer = buf;
    a.wind.loop = true;
    const bp = a.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 500;
    a.windGain = a.ctx.createGain();
    a.windGain.gain.value = 0;
    a.wind.connect(bp);
    bp.connect(a.windGain);
    a.windGain.connect(a.master);
    a.wind.start();
    a.started = true;
  } catch {
    // No audio on this machine: the game plays silently.
    a.started = false;
  }
}

// Call every frame: engine pitch and wind follow the player's speed.
export function updateEngine(a, speed, drifting) {
  if (!a.started || !a.ctx) return;
  const s = Math.abs(speed);
  const f = 62 + (s / 240) * 150 + (drifting ? 18 : 0);
  a.engine.frequency.setTargetAtTime(f, a.ctx.currentTime, 0.05);
  a.engine2.frequency.setTargetAtTime(f / 2, a.ctx.currentTime, 0.05);
  a.engineGain.gain.setTargetAtTime(0.05 + (s / 240) * 0.06, a.ctx.currentTime, 0.1);
  a.windGain.gain.setTargetAtTime(Math.min(0.12, (s / 240) * 0.12), a.ctx.currentTime, 0.15);
}

// Short beep: frequency in Hz, length in seconds, kind of wave.
export function beep(a, freq, dur, type = 'sine', vol = 0.25) {
  if (!a.started || !a.ctx) return;
  try {
    const o = a.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = a.ctx.createGain();
    g.gain.setValueAtTime(vol, a.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, a.ctx.currentTime + dur);
    o.connect(g);
    g.connect(a.master);
    o.start();
    o.stop(a.ctx.currentTime + dur);
  } catch {
    /* silent */
  }
}

export function countdownBeep(a, light) {
  beep(a, light === 0 ? 880 : 440, light === 0 ? 0.5 : 0.18, 'square', 0.2);
}

export function thud(a) {
  beep(a, 90, 0.25, 'triangle', 0.4);
}

// Finish fanfare: four rising notes, then a long one.
export function fanfare(a) {
  if (!a.started) return;
  const notes = [523, 659, 784, 1047];
  notes.forEach((n, i) => {
    setTimeout(() => beep(a, n, 0.22, 'triangle', 0.3), i * 140);
  });
  setTimeout(() => beep(a, 1319, 0.6, 'triangle', 0.3), notes.length * 140);
}

export function setMuted(a, muted) {
  a.muted = muted;
  if (a.master && a.ctx) {
    a.master.gain.setTargetAtTime(muted ? 0 : 0.5, a.ctx.currentTime, 0.05);
  }
}
