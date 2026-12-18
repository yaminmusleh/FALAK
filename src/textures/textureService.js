// Generates planet textures off the main thread and publishes them through a tiny external store.
//   pass 1 ("low"): 512x256 for every planet -> unlocks the experience quickly
//   pass 2 ("hi") : full resolution, swapped in progressively
import { useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { PLANETS } from '../data/planets.js';
import { generatePlanet } from './planetGen.js';

let state = { ready: false, lowDone: 0, hiDone: 0, total: PLANETS.length, textures: {} };
const listeners = new Set();
const emit = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
export const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));
export const getState = () => state;

export const usePlanetTextures = (id) => useSyncExternalStore(subscribe, () => state.textures[id]);
export const useTextureProgress = () => useSyncExternalStore(subscribe, getState);

function makeTexture(data, w, h, format, colorSpace, anisotropy) {
  const t = new THREE.DataTexture(new Uint8Array(data.buffer ?? data), w, h, format, THREE.UnsignedByteType);
  t.colorSpace = colorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
}

function buildTextures(res, anisotropy) {
  const out = { color: makeTexture(res.color, res.w, res.h, THREE.RGBAFormat, THREE.SRGBColorSpace, anisotropy) };
  if (res.bump) out.bump = makeTexture(res.bump, res.w, res.h, THREE.RedFormat, THREE.NoColorSpace, anisotropy);
  if (res.rough) out.rough = makeTexture(res.rough, res.w, res.h, THREE.RGFormat, THREE.NoColorSpace, anisotropy);
  if (res.clouds) out.clouds = makeTexture(res.clouds, res.cloudsW, res.cloudsH, THREE.RGBAFormat, THREE.SRGBColorSpace, anisotropy);
  return out;
}

const disposeSet = (set) => set && Object.values(set).forEach((t) => t && t.dispose());

let started = false;
export function startTextureGeneration(quality) {
  if (started) return;
  started = true;

  const ids = PLANETS.map((p) => p.id);
  const task = (id, pass, w) => ({ id, pass, w, h: w / 2 });
  const tasks = [...ids.map((id) => task(id, 'low', quality.lowW)), ...ids.map((id) => task(id, 'hi', quality.hiW))];

  // A planet whose generation fails keeps its flat fallback colour; the experience still starts.
  const finish = (t, res) => {
    if (res) {
      try {
        const next = buildTextures({ ...res, w: t.w, h: t.h }, quality.anisotropy);
        const prev = state.textures[t.id];
        emit({ textures: { ...state.textures, [t.id]: next } });
        if (prev) setTimeout(() => disposeSet(prev), 1000);
      } catch (err) {
        console.warn(`[textures] upload failed for ${t.id}`, err);
      }
    }
    if (t.pass === 'low') {
      const lowDone = state.lowDone + 1;
      emit({ lowDone, ready: lowDone >= state.total });
    } else {
      emit({ hiDone: state.hiDone + 1 });
    }
  };

  let workers = [];
  try {
    const n = Math.max(1, Math.min(quality.workers, tasks.length));
    workers = Array.from({ length: n }, () => new Worker(new URL('./planetWorker.js', import.meta.url), { type: 'module' }));
  } catch (err) {
    console.warn('[textures] Web Workers unavailable, generating low-res on the main thread', err);
    workers = [];
  }

  if (workers.length === 0) {
    // Fallback: low-res only, one planet per macrotask so the page stays responsive.
    const lows = tasks.filter((t) => t.pass === 'low');
    const step = () => {
      const t = lows.shift();
      if (!t) return;
      let res = null;
      try { res = generatePlanet(t.id, t.w, t.h); } catch (err) { console.warn(err); }
      finish(t, res);
      setTimeout(step, 0);
    };
    setTimeout(step, 0);
    return;
  }

  let next = 0;
  const pump = (worker) => {
    if (next >= tasks.length) { worker.terminate(); return; }
    const t = tasks[next++];
    worker.current = t;
    worker.postMessage(t);
  };
  workers.forEach((worker) => {
    worker.onmessage = (e) => {
      const { error, result } = e.data;
      if (error) console.warn(`[textures] ${worker.current.id}: ${error}`);
      finish(worker.current, error ? null : result);
      pump(worker);
    };
    worker.onerror = (e) => {
      console.warn('[textures] worker error', e.message);
      finish(worker.current, null);
      pump(worker);
    };
    pump(worker);
  });
}
