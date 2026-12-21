// Generates planet textures off the main thread and publishes them through a tiny external store.
//   pass 1 ("low"): 512x256 for every planet -> unlocks the experience quickly
//   pass 2 ("hi") : full resolution, swapped in progressively
import { useSyncExternalStore } from 'react';
import * as THREE from 'three';
import { PLANETS } from '../data/planets.js';
import { generatePlanet, setEarthMask } from './planetGen.js';
import landUrl from '../assets/earth-land.png';

let state = { ready: false, lowDone: 0, hiDone: 0, total: PLANETS.length, textures: {}, realEarth: false };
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
  // Material ID map: exact integers, so no filtering or mipmaps. Also kept on the CPU for click picking.
  const mat = new THREE.DataTexture(new Uint8Array(res.mat.buffer ?? res.mat), res.w, res.h, THREE.RedFormat, THREE.UnsignedByteType);
  mat.minFilter = THREE.NearestFilter; mat.magFilter = THREE.NearestFilter; mat.generateMipmaps = false;
  mat.wrapS = THREE.RepeatWrapping; mat.wrapT = THREE.ClampToEdgeWrapping; mat.needsUpdate = true;
  out.mat = mat;
  out.matData = mat.image.data; out.matW = res.w; out.matH = res.h;
  if (res.clouds) out.clouds = makeTexture(res.clouds, res.cloudsW, res.cloudsH, THREE.RGBAFormat, THREE.SRGBColorSpace, anisotropy);
  return out;
}

const disposeSet = (set) => set && Object.values(set).forEach((t) => t && typeof t.dispose === 'function' && t.dispose());

let started = false;

/** Decodes the land/sea mask PNG on the main thread (universally supported), returns raw 8-bit data. */
function loadEarthMask() {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth; c.height = img.naturalHeight;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(img, 0, 0);
        const rgba = ctx.getImageData(0, 0, c.width, c.height).data;
        const data = new Uint8Array(c.width * c.height);
        for (let i = 0; i < data.length; i++) data[i] = rgba[i * 4];
        resolve({ data, w: c.width, h: c.height });
      } catch (err) { console.warn('[textures] mask decode failed', err); resolve(null); }
    };
    img.onerror = () => { console.warn('[textures] mask failed to load'); resolve(null); };
    img.src = landUrl;
  });
}

export async function startTextureGeneration(quality) {
  if (started) return;
  started = true;

  // The real Earth map needs the mask; if it cannot load, Earth falls back to a procedural planet.
  const mask = await loadEarthMask();
  if (mask) emit({ realEarth: true });

  const ids = PLANETS.map((p) => p.id);
  const task = (id, pass, w) => ({ id, pass, w, h: w / 2 });
  const tasks = [...ids.map((id) => task(id, 'low', quality.lowW)), ...ids.map((id) => task(id, 'hi', quality.hiW))];
  if (mask && quality.ultraEarth) tasks.push(task('earth', 'ultra', 4096)); // razor-sharp world map on strong desktops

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
    } else if (t.pass === 'hi') {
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
    if (mask) setEarthMask(mask.data, mask.w, mask.h);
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
      if (e.data.type === 'mask-ready') { pump(worker); return; }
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
    if (mask) worker.postMessage({ type: 'mask', buffer: mask.data.slice().buffer, w: mask.w, h: mask.h });
    else pump(worker);
  });
}
