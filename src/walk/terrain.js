// Procedural terrain for first-person exploration.
// ONE profile per planet generates BOTH the GLSL used by the GPU and the JavaScript used by the CPU
// (spawn height, "follow the ground" mode), so the two always agree. Integer hashing keeps them identical.

export const TERRAIN = {
  mars: {
    fbm: [{ f: 0.0025, a: 180, o: 5, off: [0, 0] }, { f: 0.012, a: 22, o: 3, off: [40, 40] }],
    crater: [{ f: 0.004, a: 14, seed: 1 }],
  },
  venus: {
    fbm: [{ f: 0.002, a: 90, o: 5, off: [10, 20] }, { f: 0.015, a: 14, o: 4, off: [70, 30] }],
    crater: [{ f: 0.003, a: 8, seed: 4 }],
  },
  mercury: {
    fbm: [{ f: 0.003, a: 120, o: 5, off: [0, 0] }],
    crater: [{ f: 0.0035, a: 34, seed: 1 }, { f: 0.012, a: 9, seed: 2 }, { f: 0.04, a: 2, seed: 3 }],
  },
};

// Look of each walkable world. Colours are display-space RGB (0..1).
export const WALK_LOOK = {
  mars: {
    sky: { zenith: [0.46, 0.33, 0.27], horizon: [0.84, 0.63, 0.49], below: [0.62, 0.45, 0.34] },
    fog: { color: [0.78, 0.58, 0.45], density: 0.0011 },
    ambient: [0.34, 0.26, 0.22], sun: { elev: 40, az: 35, color: [1.0, 0.93, 0.82], intensity: 1.0, size: 0.012, glow: 0.9 },
    ground: { a: [0.42, 0.24, 0.16], b: [0.78, 0.5, 0.33], rock: [0.3, 0.2, 0.16] },
    stars: false, speed: 22, rocks: 700,
  },
  venus: {
    sky: { zenith: [0.6, 0.4, 0.17], horizon: [0.86, 0.6, 0.3], below: [0.8, 0.55, 0.27] },
    fog: { color: [0.78, 0.54, 0.27], density: 0.0028 },
    ambient: [0.5, 0.34, 0.17], sun: { elev: 55, az: 20, color: [1.0, 0.8, 0.5], intensity: 0.7, size: 0.045, glow: 1.0 },
    ground: { a: [0.2, 0.14, 0.1], b: [0.46, 0.3, 0.18], rock: [0.15, 0.11, 0.09] },
    stars: false, speed: 20, rocks: 800,
  },
  // Gas and ice giants: no ground, so you fly through the cloud layers (see CloudWorld.jsx)
  jupiter: {
    cloud: { zenith: [0.62, 0.48, 0.36], horizon: [0.92, 0.78, 0.58], lit: [1.0, 0.9, 0.72], shade: [0.5, 0.3, 0.19], deep: [0.18, 0.08, 0.05], bands: 0.9, sun: { elev: 35, az: 30 } },
    speed: 70,
  },
  saturn: {
    cloud: { zenith: [0.7, 0.62, 0.46], horizon: [0.94, 0.86, 0.66], lit: [1.0, 0.94, 0.78], shade: [0.55, 0.46, 0.32], deep: [0.2, 0.15, 0.08], bands: 0.45, sun: { elev: 30, az: 20 } },
    speed: 70,
  },
  uranus: {
    cloud: { zenith: [0.32, 0.62, 0.72], horizon: [0.7, 0.9, 0.93], lit: [0.92, 1.0, 1.0], shade: [0.36, 0.6, 0.68], deep: [0.04, 0.13, 0.2], bands: 0.2, sun: { elev: 28, az: 10 } },
    speed: 60,
  },
  neptune: {
    cloud: { zenith: [0.04, 0.1, 0.42], horizon: [0.3, 0.5, 0.9], lit: [0.72, 0.84, 1.0], shade: [0.1, 0.2, 0.55], deep: [0.01, 0.03, 0.14], bands: 0.35, sun: { elev: 25, az: 40 } },
    speed: 90,
  },
  mercury: {
    sky: { zenith: [0, 0, 0], horizon: [0, 0, 0], below: [0, 0, 0] },
    fog: { color: [0, 0, 0], density: 0.00022 },
    ambient: [0.025, 0.025, 0.03], sun: { elev: 22, az: 60, color: [1.0, 0.97, 0.92], intensity: 1.45, size: 0.032, glow: 1.4 },
    ground: { a: [0.2, 0.19, 0.18], b: [0.52, 0.5, 0.47], rock: [0.14, 0.135, 0.13] },
    stars: true, speed: 26, rocks: 500,
  },
};

// ------------------------------------------------------------------ JavaScript side
function ihash(x, y, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function vn(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y);
  let fx = x - ix, fy = y - iy;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = ihash(ix, iy, 0), b = ihash(ix + 1, iy, 0), c = ihash(ix, iy + 1, 0), d = ihash(ix + 1, iy + 1, 0);
  return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
}
function fb(x, y, oct) {
  let a = 0.5, s = 0;
  for (let i = 0; i < oct; i++) { s += a * vn(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; }
  return s;
}
function cr(px, py, seed) {
  const cx = Math.floor(px), cy = Math.floor(py);
  let h = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const ix = cx + i, iy = cy + j;
    if (ihash(ix, iy, seed * 8 + 1) < 0.45) continue;
    const ccx = ix + ihash(ix, iy, seed * 8 + 2), ccy = iy + ihash(ix, iy, seed * 8 + 3);
    const rad = 0.18 + 0.3 * ihash(ix, iy, seed * 8 + 4);
    const d = Math.hypot(px - ccx, py - ccy) / rad;
    const bowl = d < 1 ? -(1 - d * d) : 0;
    const t = (d - 1.05) * 4;
    h += bowl + 0.5 * Math.exp(-t * t);
  }
  return h;
}

export function terrainHeight(planetId, x, z) {
  const p = TERRAIN[planetId];
  let h = 0;
  for (const l of p.fbm) h += (fb(x * l.f + l.off[0], z * l.f + l.off[1], l.o) - 0.5) * l.a;
  for (const l of p.crater) h += cr(x * l.f, z * l.f, l.seed) * l.a;
  return h;
}

// ------------------------------------------------------------------ GLSL side
export function terrainGLSL(planetId) {
  const p = TERRAIN[planetId];
  const f = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n));
  const layers = [
    ...p.fbm.map((l) => `h += (fb(p * ${f(l.f)} + vec2(${f(l.off[0])}, ${f(l.off[1])}), ${l.o}) - 0.5) * ${f(l.a)};`),
    ...p.crater.map((l) => `h += cr(p * ${f(l.f)}, ${l.seed}) * ${f(l.a)};`),
  ].join('\n  ');
  return /* glsl */ `
uint ih(ivec2 c, int s) {
  uint h = (uint(c.x) * 374761393u) ^ (uint(c.y) * 668265263u) ^ (uint(s) * 2246822519u);
  h = (h ^ (h >> 13u)) * 1274126177u;
  h ^= h >> 16u;
  return h;
}
float hr(ivec2 c, int s) { return float(ih(c, s)) * (1.0 / 4294967296.0); }
float vn(vec2 p) {
  ivec2 i = ivec2(floor(p));
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hr(i, 0), hr(i + ivec2(1, 0), 0), f.x), mix(hr(i + ivec2(0, 1), 0), hr(i + ivec2(1, 1), 0), f.x), f.y);
}
float fb(vec2 p, int oct) {
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 6; i++) { if (i >= oct) break; s += a * vn(p); p = p * 2.03 + vec2(17.1, 9.7); a *= 0.5; }
  return s;
}
float cr(vec2 g, int seed) {
  ivec2 ip = ivec2(floor(g));
  float h = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = 0; i <= 2; i++) {
    ivec2 c = ip + ivec2(i - 1, j);
    if (hr(c, seed * 8 + 1) < 0.45) continue;
    vec2 cc = vec2(c) + vec2(hr(c, seed * 8 + 2), hr(c, seed * 8 + 3));
    float rad = 0.18 + 0.3 * hr(c, seed * 8 + 4);
    float d = length(g - cc) / rad;
    float bowl = d < 1.0 ? -(1.0 - d * d) : 0.0;
    float t = (d - 1.05) * 4.0;
    h += bowl + 0.5 * exp(-t * t);
  }
  return h;
}
float terrainH(vec2 p) {
  float h = 0.0;
  ${layers}
  return h;
}
`;
}
