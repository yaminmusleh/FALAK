import * as THREE from 'three';
import { fbm, clamp, smoothstep } from './noise.js';

// Radial profile of Saturn's rings, in planet radii (C, B, Cassini Division, A, Encke Gap).
export const RING_INNER = 1.24;
export const RING_OUTER = 2.27;

const edge = (x, a, b, w = 0.01) => smoothstep(a - w, a + w, x) * (1 - smoothstep(b - w, b + w, x));

let cached = null;
export function getRingTexture(width = 2048) {
  if (cached) return cached;
  const rows = 2;
  const data = new Uint8Array(width * rows * 4);
  for (let x = 0; x < width; x++) {
    const r = RING_INNER + (RING_OUTER - RING_INNER) * (x / (width - 1));
    let a =
      0.2 * edge(r, 1.24, 1.525) + 0.86 * edge(r, 1.525, 1.95) + 0.06 * edge(r, 1.95, 2.03) + 0.62 * edge(r, 2.03, 2.27, 0.006);
    a *= 0.8 + 0.4 * fbm(r * 70, 1.3, 2.1, 4);
    a *= 1 - 0.92 * Math.exp(-Math.pow((r - 2.218) / 0.004, 2)); // Encke gap
    a = clamp(a, 0, 1);
    const grain = 0.88 + 0.24 * fbm(r * 220, 4.1, 0.3, 3);
    const warm = smoothstep(1.5, 1.95, r); // B ring is brighter and warmer
    const cr = (150 + 66 * warm) * grain, cg = (134 + 58 * warm) * grain, cb = (112 + 46 * warm) * grain;
    for (let y = 0; y < rows; y++) {
      const o = (y * width + x) * 4;
      data[o] = cr; data[o + 1] = cg; data[o + 2] = cb; data[o + 3] = a * 255;
    }
  }
  const tex = new THREE.DataTexture(data, width, rows, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  cached = tex;
  return tex;
}
