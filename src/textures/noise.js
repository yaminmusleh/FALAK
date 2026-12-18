// Pure maths helpers (no browser APIs) so they run in a Web Worker and in Node.

export function createRng(seed) {
  let s = seed | 0;
  return function rng() {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const perm = new Uint8Array(512);
const vals = new Float32Array(256);
{
  const rng = createRng(1337);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i++) p[i] = i;
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = p[i];
    p[i] = p[j];
    p[j] = t;
  }
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  for (let i = 0; i < 256; i++) vals[i] = rng();
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const mix = (a, b, t) => a + (b - a) * t;
export function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

/** 3D value noise, range 0..1 */
export function noise3(x, y, z) {
  const fx = Math.floor(x), fy = Math.floor(y), fz = Math.floor(z);
  const X = fx & 255, Y = fy & 255, Z = fz & 255;
  x -= fx; y -= fy; z -= fz;
  const u = x * x * (3 - 2 * x), v = y * y * (3 - 2 * y), w = z * z * (3 - 2 * z);
  const a = perm[X] + Y, b = perm[X + 1] + Y;
  const aa = perm[a] + Z, ab = perm[a + 1] + Z, ba = perm[b] + Z, bb = perm[b + 1] + Z;
  const c000 = vals[perm[aa]], c001 = vals[perm[aa + 1]];
  const c010 = vals[perm[ab]], c011 = vals[perm[ab + 1]];
  const c100 = vals[perm[ba]], c101 = vals[perm[ba + 1]];
  const c110 = vals[perm[bb]], c111 = vals[perm[bb + 1]];
  const x00 = c000 + u * (c100 - c000), x01 = c001 + u * (c101 - c001);
  const x10 = c010 + u * (c110 - c010), x11 = c011 + u * (c111 - c011);
  const y0 = x00 + v * (x10 - x00), y1 = x01 + v * (x11 - x01);
  return y0 + w * (y1 - y0);
}

/** Fractal Brownian motion, roughly 0..1 centred on 0.5 */
export function fbm(x, y, z, octaves = 5, gain = 0.5, lacunarity = 2.0) {
  let sum = 0, amp = 0.5, norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise3(x, y, z);
    norm += amp;
    amp *= gain;
    const nx = 0.8 * x + 0.6 * z;
    const nz = -0.6 * x + 0.8 * z;
    x = nx * lacunarity + 17.1;
    y = y * lacunarity + 3.7;
    z = nz * lacunarity + 9.2;
  }
  return sum / norm;
}

/** Integer-lattice hash -> 0..1 */
export function ihash(x, y, z, s) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ Math.imul(s, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** Colour ramp with a 256-entry lookup table. stops: [[t, r, g, b], ...] */
export function makeRamp(stops) {
  const N = 256;
  const lut = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    let k = 0;
    while (k < stops.length - 2 && t > stops[k + 1][0]) k++;
    const a = stops[k], b = stops[k + 1];
    const f = clamp((t - a[0]) / (b[0] - a[0]), 0, 1);
    for (let c = 0; c < 3; c++) lut[i * 3 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f;
  }
  return (t, out) => {
    const x = clamp(t, 0, 1) * (N - 1);
    const i = x | 0;
    const f = x - i;
    const j = i < N - 1 ? i + 1 : i;
    out[0] = lut[i * 3] + (lut[j * 3] - lut[i * 3]) * f;
    out[1] = lut[i * 3 + 1] + (lut[j * 3 + 1] - lut[i * 3 + 1]) * f;
    out[2] = lut[i * 3 + 2] + (lut[j * 3 + 2] - lut[i * 3 + 2]) * f;
  };
}
