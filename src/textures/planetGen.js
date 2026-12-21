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

// ---------------------------------------------------------------- real Earth data
// A land/sea coverage mask (Natural Earth, public domain) is injected before Earth is generated.
let MASK = null;
const DEG = 180 / Math.PI;

export function setEarthMask(data, w, h) {
  const f = Math.max(1, Math.round(w / 512));
  const cw = Math.floor(w / f), ch = Math.floor(h / f);
  let coast = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    let sum = 0;
    for (let j = 0; j < f; j++) for (let i = 0; i < f; i++) sum += data[(y * f + j) * w + x * f + i];
    coast[y * cw + x] = sum / (f * f * 255);
  }
  // two box-blur passes: gives a smooth "how close is land" field used for continental shelves
  const R = 4;
  for (let pass = 0; pass < 2; pass++) {
    const tmp = new Float32Array(cw * ch);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      let a = 0;
      for (let k = -R; k <= R; k++) a += coast[y * cw + ((x + k + cw) % cw)];
      tmp[y * cw + x] = a / (2 * R + 1);
    }
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      let a = 0;
      for (let k = -R; k <= R; k++) a += tmp[clamp(y + k, 0, ch - 1) * cw + x];
      coast[y * cw + x] = a / (2 * R + 1);
    }
  }
  MASK = { data, w, h, coast, cw, ch };
}
export const hasEarthMask = () => MASK !== null;

function bilinear(arr, w, h, lam, phi) {
  const fx = ((lam + 180) / 360) * w - 0.5, fy = ((90 - phi) / 180) * h - 0.5;
  const x0 = Math.floor(fx), y0 = Math.floor(fy);
  const tx = fx - x0, ty = fy - y0;
  const xa = ((x0 % w) + w) % w, xb = (xa + 1) % w;
  const ya = clamp(y0, 0, h - 1), yb = clamp(y0 + 1, 0, h - 1);
  const a = arr[ya * w + xa], b = arr[ya * w + xb], c = arr[yb * w + xa], d = arr[yb * w + xb];
  return a + (b - a) * tx + (c - a + (a - b - c + d) * tx) * ty;
}
const landCoverage = (lam, phi) => bilinear(MASK.data, MASK.w, MASK.h, lam, phi) / 255;
const coastNear = (lam, phi) => bilinear(MASK.coast, MASK.cw, MASK.ch, lam, phi);

// Climate / terrain regions: [centre lon, centre lat, radius lon, radius lat] in degrees
const gauss = (lam, phi, r) => { const dx = (lam - r[0]) / r[2], dy = (phi - r[1]) / r[3]; return Math.exp(-(dx * dx + dy * dy)); };
const maxG = (lam, phi, list, gain = 1.3) => { let m = 0; for (const r of list) { const g = gauss(lam, phi, r); if (g > m) m = g; } return Math.min(1, m * gain); };
const DESERTS = [[15, 24, 30, 7], [43, 24, 11, 7], [105, 42, 14, 5], [84, 40, 7, 3], [134, -25, 15, 8], [22, -23, 8, 5], [-70, -22, 2.5, 9], [71, 27, 6, 3.5], [-113, 35, 8, 6], [8, 31, 6, 3], [55, 32, 7, 5], [-6, 22, 12, 5], [30, 22, 10, 5], [-70, -40, 5, 6], [-105, 28, 5, 4]];
const RAIN = [[-62, -4, 14, 8], [22, 0, 9, 5], [108, 0, 17, 6], [-78, 5, 4, 6], [-85, 11, 5, 5], [100, 15, 6, 6], [143, -5, 6, 3], [49, -18, 2, 6], [-5, 6, 8, 3]];
const TEMP_FOREST = [[-82, 40, 11, 8], [10, 49, 14, 6], [118, 32, 10, 8], [135, 36, 6, 5], [-122, 45, 5, 7], [145, -38, 6, 4], [-72, -40, 3, 6], [30, 52, 15, 5], [-52, -26, 6, 6]];
const GRASSLAND = [[-100, 42, 10, 8], [-62, -34, 7, 6], [75, 50, 25, 4], [20, 10, 28, 5], [35, -10, 10, 8], [135, -18, 15, 5], [-50, -14, 8, 7], [20, -30, 8, 4]];
const MOUNTAINS = [[85, 31, 14, 5], [-72, -15, 2.8, 12], [-70, -40, 2.5, 12], [-72, 6, 2.5, 5], [-112, 45, 5, 14], [-108, 36, 4, 5], [10, 46.5, 5, 2], [40, 42, 6, 2], [60, 58, 2, 10], [38, 9, 4, 4], [-5, 32, 5, 2], [95, 28, 8, 3], [71, 38, 6, 3], [-80, 37, 3, 7], [140, -5, 10, 2.5], [147, -37, 3, 5], [-120, 38, 2, 7], [160, 62, 8, 6], [105, 50, 12, 4]];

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
    const cf = craterField(x, y, z, 10, 23, 0.13);
    S.m = Math.abs(lat) > 1.47 ? 3 : cf < -0.02 ? 2 : b > 0.52 ? 1 : 0;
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
    S.m = v > 0.5 ? 0 : 1;
  };
}

function earthProcedural() {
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
    S.m = ice > 0.5 ? 2 : hgt > 0 ? 4 : 0;
  };
}


function earthReal() {
  const oceanRamp = makeRamp([[0, 3, 15, 46], [0.35, 6, 30, 78], [0.7, 12, 58, 104], [1, 30, 100, 134]]);
  const C = [0, 0, 0];
  const COL = {
    grass: [118, 130, 64], boreal: [38, 68, 48], temperate: [56, 96, 46], rain: [24, 70, 36],
    tundra: [138, 134, 112], desert: [208, 176, 118], mount: [112, 98, 84], snow: [238, 244, 248],
  };
  return (x, y, z, lon, lat, cL, sL, S) => {
    const lam = lon * DEG - 180, phi = lat * DEG, aphi = Math.abs(phi);
    const land = smoothstep(0.4, 0.6, landCoverage(lam, phi));
    const n1 = fbm(x * 7 + 4, y * 7 + 1, z * 7 + 9, 4, 0.55) - 0.5;
    const n2 = fbm(x * 2.3 + 8, y * 2.3 + 5, z * 2.3 + 2, 4, 0.5) - 0.5;

    // ---- ocean
    const shallow = clamp(coastNear(lam, phi) * 1.7 + n2 * 0.25 - 0.05, 0, 1);
    oceanRamp(Math.pow(shallow, 0.8), C);
    let or = C[0], og = C[1], ob = C[2];
    const seaIce = smoothstep(phi > 0 ? 76 : 72, phi > 0 ? 82 : 77, aphi + n2 * 6);
    or = mix(or, 232, seaIce); og = mix(og, 240, seaIce); ob = mix(ob, 247, seaIce);

    if (land < 0.001) {
      S.r = or; S.g = og; S.b = ob; S.h = 0; S.rough = mix(0.26, 0.5, seaIce);
      S.m = seaIce > 0.5 ? 2 : shallow > 0.45 ? 1 : 0;
      return;
    }

    // ---- land: blend climate regions
    const wIce = Math.max(smoothstep(-60, -66, phi), phi > 58 ? gauss(lam, phi, [-42, 73, 30, 11]) * 1.6 : 0, smoothstep(79, 84, phi));
    const wMount = maxG(lam, phi, MOUNTAINS, 1.25) * (0.75 + 0.5 * (n1 + 0.5));
    const wDesert = maxG(lam, phi, DESERTS, 1.5) * (0.8 + 0.4 * (n2 + 0.5));
    const wRain = maxG(lam, phi, RAIN, 1.35);
    const wTemp = maxG(lam, phi, TEMP_FOREST, 1.2);
    const wBoreal = phi > 0 ? smoothstep(47, 53, phi) * (1 - smoothstep(63, 69, phi + n2 * 6)) : 0;
    const wGrass = maxG(lam, phi, GRASSLAND, 1.2);
    const wTundra = phi > 0 ? smoothstep(62, 69, phi + n2 * 6) : smoothstep(-52, -56, phi) * 0.6;

    let r = COL.grass[0], g = COL.grass[1], b = COL.grass[2];
    const lerpCol = (c, w) => { r = mix(r, c[0], w); g = mix(g, c[1], w); b = mix(b, c[2], w); };
    lerpCol(COL.boreal, wBoreal * (1 - wGrass * 0.7));
    lerpCol(COL.temperate, wTemp);
    lerpCol(COL.rain, wRain);
    lerpCol(COL.tundra, wTundra);
    lerpCol(COL.desert, wDesert);
    lerpCol(COL.mount, wMount);
    const peaks = smoothstep(0.8, 1.0, wMount + n1 * 0.6);
    lerpCol(COL.snow, peaks * 0.22);
    lerpCol(COL.snow, wIce);
    const shade = 1 + n1 * 0.5 + (fbm(x * 30, y * 30, z * 30, 3, 0.55) - 0.5) * 0.28;
    r *= shade; g *= shade; b *= shade;

    const forest = Math.max(wRain, wTemp, wBoreal);
    S.m = wIce > 0.5 ? 2 : wMount > 0.5 ? 6 : wDesert > 0.5 ? 5 : wTundra > 0.5 ? 7 : forest > 0.5 ? 3 : 4;
    S.h = clamp(0.08 + wMount * 0.6 + n1 * 0.25 + wIce * 0.1, 0, 1);
    S.rough = mix(0.86, 0.55, wIce);
    S.r = mix(or, r, land); S.g = mix(og, g, land); S.b = mix(ob, b, land);
    if (land < 0.999) { S.h *= land; S.rough = mix(0.26, S.rough, land); }
  };
}

function earth() {
  return MASK ? earthReal() : earthProcedural();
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
    S.m = cap > 0.5 ? 2 : h < 0.33 ? 3 : dark > 0.5 ? 1 : 0;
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
    S.m = e < 1.0 ? 2 : pol > 0.85 ? 3 : s > 0.55 ? 0 : 1;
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
    S.m = pol > 0.5 ? 2 : s > 0.5 ? 0 : 1;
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
    S.m = Math.abs(lat) > 1.0 ? 1 : 0;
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
    S.m = spot > 0.5 ? 1 : white > 0.06 ? 2 : 0;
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
  const mat = new Uint8ClampedArray(W * H);
  const cosLon = new Float32Array(W), sinLon = new Float32Array(W), lons = new Float32Array(W);
  for (let rx = 0; rx < W; rx++) {
    const lon = ((rx + 0.5) / W) * TAU;
    lons[rx] = lon; cosLon[rx] = Math.cos(lon); sinLon[rx] = Math.sin(lon);
  }
  const S = { r: 0, g: 0, b: 0, h: 0.5, rough: 0.9, m: 0 };
  let i = 0;
  for (let ry = 0; ry < H; ry++) {
    const lat = ((ry + 0.5) / H - 0.5) * Math.PI;
    const cl = Math.cos(lat), sl = Math.sin(lat);
    for (let rx = 0; rx < W; rx++) {
      const cL = cosLon[rx], sL = sinLon[rx];
      sample(cl * cL, sl, cl * sL, lons[rx], lat, cL, sL, S);
      const o = i * 4;
      color[o] = S.r; color[o + 1] = S.g; color[o + 2] = S.b; color[o + 3] = 255;
      mat[i] = S.m;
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
  return { color, bump, rough, mat, clouds, cloudsW, cloudsH };
}
