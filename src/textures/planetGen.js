// Procedural planet surface generator.
// Pure maths on typed arrays: runs in a Web Worker (browser) and in Node (preview script).
// Output is an equirectangular map, row 0 = south pole (matches THREE.DataTexture, flipY=false).

import { fbm, ihash, clamp, mix, smoothstep, makeRamp } from './noise.js';

const TAU = Math.PI * 2;

/** fbm on a cylinder: low frequency A around the planet, high frequency B along latitude -> zonal streaks */
function cyl(cL, sL, lat, A, B, oct, off) {
  return fbm(cL * A + off, sL * A + off * 0.7, lat * B + off * 1.3, oct, 0.55);
}

/** Additive crater height field using jittered cells (8 nearest cells only). */
function craterField(x, y, z, scale, seed, depth) {
  const px = x * scale, py = y * scale, pz = z * scale;
  const cx = Math.floor(px), cy = Math.floor(py), cz = Math.floor(pz);
  const sx = px - cx > 0.5 ? 1 : -1;
  const sy = py - cy > 0.5 ? 1 : -1;
  const sz = pz - cz > 0.5 ? 1 : -1;
  let h = 0;
  for (let i = 0; i < 2; i++) {
    const ix = cx + (i ? sx : 0);
    for (let j = 0; j < 2; j++) {
      const iy = cy + (j ? sy : 0);
      for (let k = 0; k < 2; k++) {
        const iz = cz + (k ? sz : 0);
        const rr = ihash(ix, iy, iz, seed + 3);
        if (rr < 0.4) continue;
        const r = 0.12 + 0.26 * ((rr - 0.4) / 0.6);
        const dx = px - (ix + 0.2 + 0.6 * ihash(ix, iy, iz, seed));
        const dy = py - (iy + 0.2 + 0.6 * ihash(ix, iy, iz, seed + 1));
        const dz = pz - (iz + 0.2 + 0.6 * ihash(ix, iy, iz, seed + 2));
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > r * r * 2.6) continue;
        const t = Math.sqrt(d2) / r;
        const bowl = t < 1 ? -(1 - t * t) * 0.9 : 0;
        const rim = 0.5 * Math.exp(-Math.pow((t - 1.02) * 4.2, 2));
        h += depth * (bowl + rim);
      }
    }
  }
  return h;
}

// ---------------------------------------------------------------- samplers
// Each factory returns (x,y,z, lon,lat, cosLon,sinLon, S) and fills S = {r,g,b,h,rough}

function mercury() {
  const ramp = makeRamp([[0, 50, 47, 45], [0.45, 108, 101, 94], [0.75, 158, 150, 140], [1, 205, 198, 186]]);
  const C = [0, 0, 0];
  return (x, y, z, lon, lat, cL, sL, S) => {
    const b = fbm(x * 2.4 + 1.3, y * 2.4 + 7.1, z * 2.4 + 3.3, 6, 0.55);
    let h = 0.5 + (b - 0.5) * 1.3;
    h += craterField(x, y, z, 4.0, 11, 0.2) + craterField(x, y, z, 10, 23, 0.13) + craterField(x, y, z, 24, 37, 0.08);
    const fine = fbm(x * 40, y * 40, z * 40, 2, 0.5) - 0.5;
    ramp(clamp(h * 0.9 + fine * 0.25 + 0.04, 0, 1), C);
    S.r = C[0]; S.g = C[1]; S.b = C[2]; S.h = clamp(h, 0, 1);
  };
}

function venus() {
  const ramp = makeRamp([[0, 186, 146, 82], [0.35, 214, 180, 114], [0.65, 234, 211, 158], [1, 248, 238, 206]]);
  const C = [0, 0, 0];
  return (x, y, z, lon, lat, cL, sL, S) => {
    const w1 = fbm(x * 1.8 + 4.1, y * 3.2 + 2.2, z * 1.8 + 8.3, 4, 0.5);
    const v = fbm(x * 2.4 + w1 * 1.7, y * 8 + w1 * 2.2, z * 2.4 + w1 * 1.7, 6, 0.55);
    ramp((v - 0.28) * 1.8, C);
    S.r = C[0]; S.g = C[1]; S.b = C[2];
  };
}

function earth() {
  const SEA = 0.56;
  const landRamp = makeRamp([[0, 40, 84, 38], [0.35, 82, 112, 48], [0.65, 136, 128, 78], [1, 176, 152, 104]]);
  const oceanRamp = makeRamp([[0, 3, 17, 50], [0.4, 6, 38, 90], [0.8, 20, 84, 126], [1, 50, 140, 158]]);
  const C = [0, 0, 0];
  return (x, y, z, lon, lat, cL, sL, S) => {
    const w = fbm(x * 1.6 + 5.2, y * 1.6 + 1.7, z * 1.6 + 9.1, 3, 0.5) * 0.5;
    const cont = fbm(x * 1.45 + w + 2, y * 1.45 + w + 8, z * 1.45 + w + 4, 7, 0.52);
    const det = fbm(x * 12 + 3, y * 12 + 3, z * 12 + 3, 4, 0.55) - 0.5;
    const hgt = cont + det * 0.05 - SEA;
    const alat = Math.abs(lat);
    const ice = smoothstep(1.16, 1.3, alat + (fbm(x * 5, y * 5, z * 5, 3) - 0.5) * 0.3);
    let r, g, b, rough, h = 0;
    if (hgt > 0) {
      const e = clamp(hgt / 0.2, 0, 1);
      const moist = fbm(x * 2.6 + 11, y * 2.6 + 3, z * 2.6 + 7, 4, 0.5);
      const belt = Math.exp(-Math.pow((alat - 0.46) / 0.2, 2));
      const dry = clamp(0.16 + belt * 0.95 - (moist - 0.5) * 2.2, 0, 1);
      landRamp(dry, C);
      r = C[0]; g = C[1]; b = C[2];
      const mt = smoothstep(0.4, 0.95, e);
      const shade = 0.85 + det * 1.2;
      r = mix(r, 118 * shade, mt); g = mix(g, 106 * shade, mt); b = mix(b, 92 * shade, mt);
      const snow = smoothstep(0.72, 0.96, e + (alat > 0.9 ? 0.15 : 0));
      r = mix(r, 238, snow); g = mix(g, 240, snow); b = mix(b, 244, snow);
      rough = 0.86; h = 0.05 + e * 0.9;
    } else {
      const shallow = 1 - clamp(-hgt / 0.17, 0, 1);
      oceanRamp(Math.pow(shallow, 1.5), C);
      r = C[0]; g = C[1]; b = C[2];
      rough = 0.26;
    }
    r = mix(r, 236, ice); g = mix(g, 242, ice); b = mix(b, 248, ice);
    rough = mix(rough, 0.55, ice);
    S.r = r; S.g = g; S.b = b; S.h = h; S.rough = rough;
  };
}

function mars() {
  const ramp = makeRamp([[0, 92, 50, 36], [0.4, 152, 86, 56], [0.7, 190, 120, 78], [1, 216, 164, 116]]);
  const C = [0, 0, 0];
  return (x, y, z, lon, lat, cL, sL, S) => {
    const big = fbm(x * 1.5 + 6.6, y * 1.5 + 2.1, z * 1.5 + 1.2, 5, 0.55);
    const det = fbm(x * 6 + 3, y * 6 + 9, z * 6 + 5, 5, 0.55);
    let h = 0.5 + (fbm(x * 2.5 + 8, y * 2.5, z * 2.5 + 2, 6, 0.55) - 0.5) * 1.0;
    h += craterField(x, y, z, 5, 71, 0.14) + craterField(x, y, z, 14, 83, 0.08);
    const dark = smoothstep(0.46, 0.62, big);
    ramp(clamp(0.3 + det * 0.75 + (h - 0.5) * 0.4 - dark * 0.35, 0, 1), C);
    let r = C[0], g = C[1], b = C[2];
    const cap = smoothstep(1.34, 1.42, Math.abs(lat) + (fbm(x * 6, y * 6, z * 6, 3) - 0.5) * 0.12);
    r = mix(r, 238, cap); g = mix(g, 232, cap); b = mix(b, 228, cap);
    S.r = r; S.g = g; S.b = b; S.h = clamp(h, 0, 1);
  };
}

function jupiter() {
  const SPOT_LON = 3.55, SPOT_LAT = -0.4;
  const ramp = makeRamp([[0, 104, 64, 44], [0.25, 152, 98, 66], [0.45, 196, 150, 108], [0.7, 226, 196, 152], [1, 242, 228, 200]]);
  const spotRamp = makeRamp([[0, 148, 46, 30], [0.5, 188, 76, 48], [1, 224, 130, 94]]);
  const C = [0, 0, 0], D = [0, 0, 0];
  return (x, y, z, lon, lat, cL, sL, S) => {
    const alat = Math.abs(lat);
    let L = lat + (cyl(cL, sL, lat, 1.6, 6.5, 5, 2.0) - 0.5) * 0.2;
    let dl = lon - SPOT_LON;
    dl = Math.atan2(Math.sin(dl), Math.cos(dl));
    const ex = dl / 0.3, ey = (lat - SPOT_LAT) / 0.13;
    const e = ex * ex + ey * ey;
    let s = 0.5 + 0.5 * (0.5 * Math.sin(L * 16 + 0.3) + 0.32 * Math.sin(L * 31 + 1.9) + 0.18 * Math.sin(L * 8 + 2.6));
    s += 0.22 * Math.exp(-(lat * lat) / 0.05);
    s = clamp(s + (cyl(cL, sL, lat, 5, 22, 4, 5.0) - 0.5) * 0.35, 0, 1);
    ramp(s, C);
    let r = C[0], g = C[1], b = C[2];
    const pol = smoothstep(0.95, 1.3, alat);
    r = mix(r, 150, pol * 0.5); g = mix(g, 142, pol * 0.5); b = mix(b, 138, pol * 0.5);
    if (e < 2.6) {
      const sw = fbm(ex * 2 + 4, ey * 2 + 9, Math.sqrt(e) * 1.2, 4, 0.55);
      spotRamp(sw, D);
      const k = 1 - smoothstep(0.62, 1.0, e);
      const collar = smoothstep(0.9, 1.15, e) * (1 - smoothstep(1.2, 2.2, e));
      r = mix(r, 228, collar * 0.25); g = mix(g, 206, collar * 0.25); b = mix(b, 178, collar * 0.25);
      r = mix(r, D[0], k * 0.95); g = mix(g, D[1], k * 0.95); b = mix(b, D[2], k * 0.95);
    }
    S.r = r; S.g = g; S.b = b;
  };
}

function saturn() {
  const ramp = makeRamp([[0, 164, 134, 92], [0.5, 206, 180, 128], [1, 236, 220, 172]]);
  const C = [0, 0, 0];
  return (x, y, z, lon, lat, cL, sL, S) => {
    const L = lat + (cyl(cL, sL, lat, 1.5, 9, 4, 1.0) - 0.5) * 0.06;
    let s = 0.5 + 0.5 * (0.5 * Math.sin(L * 13 + 0.5) + 0.3 * Math.sin(L * 27 + 2) + 0.2 * Math.sin(L * 6 + 1));
    s = clamp(s * 0.8 + 0.1 + (cyl(cL, sL, lat, 6, 30, 3, 3.0) - 0.5) * 0.12, 0, 1);
    ramp(s, C);
    const pol = smoothstep(1.0, 1.4, Math.abs(lat));
    S.r = mix(C[0], 150, pol * 0.35); S.g = mix(C[1], 148, pol * 0.35); S.b = mix(C[2], 130, pol * 0.35);
  };
}

function uranus() {
  const ramp = makeRamp([[0, 138, 196, 208], [0.5, 164, 218, 224], [1, 190, 236, 238]]);
  const C = [0, 0, 0];
  return (x, y, z, lon, lat, cL, sL, S) => {
    let s = 0.5 + 0.5 * Math.sin(lat * 9 + 0.6) * 0.35;
    s += (cyl(cL, sL, lat, 2, 10, 4, 7.0) - 0.5) * 0.25;
    s += smoothstep(0.2, 1.3, Math.abs(lat)) * 0.18;
    ramp(s, C);
    S.r = C[0]; S.g = C[1]; S.b = C[2];
  };
}

function neptune() {
  const ramp = makeRamp([[0, 34, 62, 168], [0.5, 50, 92, 204], [1, 78, 128, 230]]);
  const C = [0, 0, 0];
  const SPOT_LON = 2.0, SPOT_LAT = -0.36;
  return (x, y, z, lon, lat, cL, sL, S) => {
    let s = 0.5 + 0.5 * (0.6 * Math.sin(lat * 11 + 1.1) + 0.4 * Math.sin(lat * 23 + 0.3)) * 0.6;
    s += (cyl(cL, sL, lat, 2.5, 12, 5, 11.0) - 0.5) * 0.35;
    ramp(s, C);
    let r = C[0], g = C[1], b = C[2];
    let dl = lon - SPOT_LON;
    dl = Math.atan2(Math.sin(dl), Math.cos(dl));
    const ex = dl / 0.3, ey = (lat - SPOT_LAT) / 0.14;
    const e = ex * ex + ey * ey;
    const spot = 1 - smoothstep(0.5, 1.0, e);
    r = mix(r, 16, spot * 0.7); g = mix(g, 30, spot * 0.7); b = mix(b, 100, spot * 0.7);
    const streak = smoothstep(0.6, 0.78, cyl(cL, sL, lat, 3.5, 16, 4, 4.0));
    const zone = Math.exp(-Math.pow((lat - (SPOT_LAT - 0.12)) / 0.14, 2)) + 0.45 * Math.exp(-Math.pow((lat + 0.85) / 0.12, 2));
    const white = streak * clamp(zone, 0, 1) * 0.7;
    r = mix(r, 222, white); g = mix(g, 236, white); b = mix(b, 255, white);
    S.r = r; S.g = g; S.b = b;
  };
}

const SPECS = {
  mercury: { make: mercury, bump: true },
  venus: { make: venus },
  earth: { make: earth, bump: true, rough: true, clouds: true },
  mars: { make: mars, bump: true },
  jupiter: { make: jupiter },
  saturn: { make: saturn },
  uranus: { make: uranus },
  neptune: { make: neptune },
};

/** Earth cloud layer: white with a procedural alpha channel. */
export function generateClouds(W, H) {
  const out = new Uint8ClampedArray(W * H * 4);
  let i = 0;
  for (let ry = 0; ry < H; ry++) {
    const lat = ((ry + 0.5) / H - 0.5) * Math.PI;
    const cl = Math.cos(lat), sl = Math.sin(lat);
    for (let rx = 0; rx < W; rx++) {
      const lon = ((rx + 0.5) / W) * TAU;
      const x = cl * Math.cos(lon), y = sl, z = cl * Math.sin(lon);
      const w = fbm(x * 2 + 21, y * 2 + 4, z * 2 + 13, 3, 0.5);
      let c = fbm(x * 3.2 + w * 1.2, y * 5.5 + w * 1.2, z * 3.2 + w * 1.2, 6, 0.55);
      const alat = Math.abs(lat);
      c += 0.1 * (Math.exp(-Math.pow((alat - 0.95) / 0.3, 2)) - Math.exp(-Math.pow((alat - 0.45) / 0.15, 2)));
      const a = smoothstep(0.52, 0.72, c);
      out[i++] = 255; out[i++] = 255; out[i++] = 255; out[i++] = a * 235;
    }
  }
  return out;
}

/**
 * @returns {{color:Uint8ClampedArray, bump:Uint8ClampedArray|null, rough:Uint8ClampedArray|null,
 *            clouds:Uint8ClampedArray|null, cloudsW:number, cloudsH:number}}
 */
export function generatePlanet(id, W, H) {
  const spec = SPECS[id];
  if (!spec) throw new Error(`Unknown planet: ${id}`);
  const sample = spec.make();
  const color = new Uint8ClampedArray(W * H * 4);
  const bump = spec.bump ? new Uint8ClampedArray(W * H) : null;
  const rough = spec.rough ? new Uint8ClampedArray(W * H * 2) : null;
  const cosLon = new Float32Array(W), sinLon = new Float32Array(W), lons = new Float32Array(W);
  for (let rx = 0; rx < W; rx++) {
    const lon = ((rx + 0.5) / W) * TAU;
    lons[rx] = lon; cosLon[rx] = Math.cos(lon); sinLon[rx] = Math.sin(lon);
  }
  const S = { r: 0, g: 0, b: 0, h: 0.5, rough: 0.9 };
  let i = 0;
  for (let ry = 0; ry < H; ry++) {
    const lat = ((ry + 0.5) / H - 0.5) * Math.PI;
    const cl = Math.cos(lat), sl = Math.sin(lat);
    for (let rx = 0; rx < W; rx++) {
      const cL = cosLon[rx], sL = sinLon[rx];
      sample(cl * cL, sl, cl * sL, lons[rx], lat, cL, sL, S);
      const o = i * 4;
      color[o] = S.r; color[o + 1] = S.g; color[o + 2] = S.b; color[o + 3] = 255;
      if (bump) bump[i] = S.h * 255;
      if (rough) { rough[i * 2] = S.rough * 255; rough[i * 2 + 1] = S.rough * 255; }
      i++;
    }
  }
  let clouds = null, cloudsW = 0, cloudsH = 0;
  if (spec.clouds) {
    cloudsW = Math.max(256, W >> 1);
    cloudsH = cloudsW >> 1;
    clouds = generateClouds(cloudsW, cloudsH);
  }
  return { color, bump, rough, clouds, cloudsW, cloudsH };
}
