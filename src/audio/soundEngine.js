// Frutiger Aero sound design, synthesised with the Web Audio API (no audio files):
// glassy bubble "bloops", shimmering chimes, airy water-like whooshes and a soft ambient pad.
// Nothing plays until the user interacts, and everything respects the on/off toggle.
import { useSyncExternalStore } from 'react';

const KEY = 'solar-system:sound';
const listeners = new Set();
let enabled = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })();
const emit = () => listeners.forEach((l) => l());

let ctx = null, master = null, dry = null, wet = null, ambient = null, lastHover = 0;

// Lydian-flavoured scale (C): bright, floating, slightly "aero". Each planet gets its own root note.
const SCALE = [1046.5, 1174.7, 1318.5, 1480.0, 1568.0, 1760.0, 1975.5, 2093.0];
const PLANET_ORDER = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];

function impulse(c, seconds = 2.2) {
  const len = Math.floor(c.sampleRate * seconds);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const n = Math.random() * 2 - 1;
      lp += (n - lp) * 0.35; // gentle low-pass: watery, not hissy
      d[i] = lp * Math.pow(1 - i / len, 3.2);
    }
  }
  return buf;
}

function noiseBuffer(c, seconds = 3) {
  const buf = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = enabled ? 0.8 : 0;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.ratio.value = 3;
  dry = ctx.createGain(); dry.gain.value = 0.85;
  wet = ctx.createGain(); wet.gain.value = 0.42;
  const conv = ctx.createConvolver();
  conv.buffer = impulse(ctx);
  dry.connect(comp); wet.connect(conv); conv.connect(comp);
  comp.connect(master); master.connect(ctx.destination);
  return ctx;
}

const out = (node, send = 0.5) => {
  node.connect(dry);
  if (send > 0) { const g = ctx.createGain(); g.gain.value = send; node.connect(g); g.connect(wet); }
};

/** Glossy "bloop": a sine that sweeps upward (or downward) with a soft pluck envelope. */
function bubble(t, from, to, vol = 0.22, dur = 0.16) {
  const o = ctx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(from, t);
  o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.55);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); out(g, 0.35);
  o.start(t); o.stop(t + dur + 0.05);
}

/** Glass bell: a pure tone plus an inharmonic partial, long watery decay. */
function glass(t, f, vol = 0.12, dur = 1.6) {
  [[1, 1], [2.76, 0.28], [5.4, 0.08]].forEach(([mul, amp]) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * mul;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol * amp, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur / (mul * 0.6 + 0.4));
    o.connect(g); out(g, 0.7);
    o.start(t); o.stop(t + dur + 0.1);
  });
}

/** Airy sweep: band-passed noise that rises (or falls) like water rushing past glass. */
function whoosh(t, dur, f0, f1, vol = 0.1) {
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx);
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9;
  bp.frequency.setValueAtTime(f0, t);
  bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(bp); bp.connect(g); out(g, 0.6);
  src.start(t); src.stop(t + dur + 0.1);

  const o = ctx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(f0 * 0.5, t);
  o.frequency.exponentialRampToValueAtTime(f1 * 0.5, t + dur);
  const og = ctx.createGain();
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(vol * 0.28, t + dur * 0.5);
  og.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(og); out(og, 0.6);
  o.start(t); o.stop(t + dur + 0.1);
}

const SOUNDS = {
  select(planetId) {
    const t = ctx.currentTime + 0.01;
    const i = Math.max(0, PLANET_ORDER.indexOf(planetId));
    const root = SCALE[(i + 2) % SCALE.length];
    bubble(t, 380, 1250, 0.26, 0.17);
    bubble(t + 0.07, 700, 1900, 0.12, 0.12);
    glass(t + 0.04, root, 0.13);
    glass(t + 0.13, root * 1.25, 0.1);   // major third
    glass(t + 0.23, root * 1.5, 0.09);                                  // fifth
    whoosh(t + 0.1, 2.5, 300, 2200, 0.085);                             // the camera flight
  },
  arrive() {
    const t = ctx.currentTime + 0.01;
    glass(t, SCALE[2] * 0.5, 0.07, 2.2);
    bubble(t + 0.05, 900, 1500, 0.07, 0.12);
  },
  back() {
    const t = ctx.currentTime + 0.01;
    bubble(t, 1300, 420, 0.22, 0.18);
    glass(t + 0.03, SCALE[4], 0.1);
    glass(t + 0.14, SCALE[2], 0.09);
    whoosh(t + 0.05, 2.0, 2000, 280, 0.075);
  },
  dive() {
    const t = ctx.currentTime + 0.01;
    whoosh(t, 2.4, 1600, 160, 0.12);
    bubble(t, 1000, 280, 0.16, 0.32);
    glass(t + 0.3, SCALE[1] * 0.5, 0.07, 2.2);
  },
  unwrap() {
    const t = ctx.currentTime + 0.01;
    for (let i = 0; i < 7; i++) glass(t + i * 0.11, SCALE[i % SCALE.length] * (i > 5 ? 2 : 1), 0.055, 1.3);
    whoosh(t, 1.8, 400, 3200, 0.06);
  },
  pick(i = 0) {
    const t = ctx.currentTime + 0.01;
    bubble(t, 520, 1500, 0.2, 0.14);
    glass(t + 0.03, SCALE[(i + 1) % SCALE.length], 0.11, 1.2);
    glass(t + 0.13, SCALE[(i + 3) % SCALE.length], 0.07, 0.9);
  },
  hover() {
    const now = performance.now();
    if (now - lastHover < 140) return;
    lastHover = now;
    const t = ctx.currentTime + 0.005;
    bubble(t, 900, 1300, 0.05, 0.07);
  },
  toggle() {
    const t = ctx.currentTime + 0.005;
    bubble(t, 500, 1100, 0.14, 0.12);
    glass(t + 0.05, SCALE[4], 0.07, 0.9);
  },
};

function startAmbient() {
  if (!ctx || ambient) return;
  const g = ctx.createGain(); g.gain.value = 0;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.4;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.05;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 260;
  lfo.connect(lfoGain); lfoGain.connect(lp.frequency); lfo.start();
  const oscs = [130.8, 196.0, 261.6, 329.6].map((f, i) => {
    const o = ctx.createOscillator(); o.type = i % 2 ? 'triangle' : 'sine';
    o.frequency.value = f; o.detune.value = (i - 1.5) * 7;
    const og = ctx.createGain(); og.gain.value = 0.25;
    o.connect(og); og.connect(lp); o.start();
    return o;
  });
  lp.connect(g); out(g, 0.8);
  g.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 6);
  ambient = { g, oscs, lfo };
}

function stopAmbient() {
  if (!ctx || !ambient) return;
  const a = ambient; ambient = null;
  a.g.gain.cancelScheduledValues(ctx.currentTime);
  a.g.gain.setValueAtTime(a.g.gain.value, ctx.currentTime);
  a.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
  setTimeout(() => { a.oscs.forEach((o) => o.stop()); a.lfo.stop(); }, 1000);
}

let walkAmb = null;
function startWalk(planetId) {
  if (!ctx || walkAmb) return;
  const kind = ['jupiter', 'saturn', 'uranus', 'neptune'].includes(planetId) ? 'cloud' : planetId;
  const g = ctx.createGain(); g.gain.value = 0;
  const nodes = [];
  if (kind === 'mars' || kind === 'venus' || kind === 'cloud') {
    // wind: filtered noise with a slow swell (Venus: a heavy low roar, clouds: a wide rushing hiss)
    const cut = kind === 'venus' ? 160 : kind === 'cloud' ? 900 : 420;
    const level = kind === 'venus' ? 0.26 : kind === 'cloud' ? 0.2 : 0.16;
    const src = ctx.createBufferSource(); src.buffer = noiseBuffer(ctx, 4); src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; lp.Q.value = 0.6;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lg = ctx.createGain(); lg.gain.value = 0.35;
    lfo.connect(lg); lg.connect(g.gain);
    src.connect(lp); lp.connect(g); lfo.start(); src.start();
    nodes.push(src, lfo);
    g.gain.linearRampToValueAtTime(level, ctx.currentTime + 3);
  } else {
    // no air on Mercury: only a faint, deep hum
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 52;
    o.connect(g); o.start(); nodes.push(o);
    g.gain.linearRampToValueAtTime(0.05, ctx.currentTime + 3);
  }
  out(g, 0.3);
  walkAmb = { g, nodes };
  if (ambient) ambient.g.gain.linearRampToValueAtTime(0.008, ctx.currentTime + 1.5); // duck the pad
}
function stopWalk() {
  if (!ctx || !walkAmb) return;
  const a = walkAmb; walkAmb = null;
  a.g.gain.cancelScheduledValues(ctx.currentTime);
  a.g.gain.setValueAtTime(a.g.gain.value, ctx.currentTime);
  a.g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
  setTimeout(() => a.nodes.forEach((n) => { try { n.stop(); } catch { /* already stopped */ } }), 1000);
  if (ambient && enabled) ambient.g.gain.linearRampToValueAtTime(0.045, ctx.currentTime + 2);
}

export const sound = {
  walkOn(planetId) { if (enabled && ensureContext()) startWalk(planetId); },
  walkOff() { stopWalk(); },
  /** Call from any user gesture: creates/resumes the AudioContext (browser autoplay rules). */
  unlock() {
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') c.resume();
    if (enabled) startAmbient();
  },
  play(name, arg) {
    if (!enabled) return;
    if (name === 'hover' && (!ctx || ctx.state !== 'running')) return; // hover is not a user gesture
    const c = ensureContext();
    if (!c) return;
    if (c.state === 'suspended') c.resume();
    SOUNDS[name]?.(arg);
  },
  isEnabled: () => enabled,
  setEnabled(on) {
    enabled = on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* ignore */ }
    const c = ensureContext();
    if (c) {
      if (c.state === 'suspended') c.resume();
      master.gain.cancelScheduledValues(c.currentTime);
      master.gain.linearRampToValueAtTime(on ? 0.8 : 0, c.currentTime + 0.15);
      if (on) { startAmbient(); SOUNDS.toggle(); } else { stopAmbient(); stopWalk(); }
    }
    emit();
  },
};

export const useSoundEnabled = () =>
  useSyncExternalStore((fn) => (listeners.add(fn), () => listeners.delete(fn)), () => enabled);
