import { MathUtils } from 'three';
import { FOV } from './constants.js';
import { RING_OUTER } from '../textures/ringTexture.js';

/** Overview layout: a gentle wave in depth, laid along X (landscape) or Y (portrait). */
export function computeLayout(planets, portrait) {
  const gap = portrait ? 0.9 : 0.75;
  const ext = planets.map((p) => (p.rings ? (portrait ? p.radius * 1.35 : p.radius * RING_OUTER) : p.radius));
  let cursor = 0;
  const centers = [];
  planets.forEach((_, i) => {
    centers.push(cursor + ext[i]);
    cursor += ext[i] * 2 + gap;
  });
  const length = cursor - gap;
  const positions = {};
  planets.forEach((p, i) => {
    const main = centers[i] - length / 2;
    const cross = Math.sin(i * 1.15 + 0.4) * (portrait ? 1.1 : 0.85);
    const depth = Math.cos(i * 0.8) * 2.4;
    positions[p.id] = portrait ? [cross, -main, depth] : [main, cross, depth];
  });
  return { positions, length };
}

/** Camera distance so that all eight planets fit with a little breathing room. */
export function computeOverview(layout, aspect, portrait) {
  const tanH = Math.tan(MathUtils.degToRad(FOV / 2));
  const fitMain = portrait ? (layout.length * 0.54) / tanH : (layout.length * 0.55) / (tanH * aspect);
  const fitCross = portrait ? 4.2 / (tanH * aspect) : 3.2 / tanH;
  const distance = Math.max(fitMain, fitCross);
  return { distance, height: distance * 0.1 };
}
