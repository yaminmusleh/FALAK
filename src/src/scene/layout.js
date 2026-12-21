import { MathUtils } from 'three';
import { FOV, OVERVIEW_ZOOM_OUT, SHEET_BREAKPOINT } from './constants.js';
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
  const distance = Math.max(fitMain, fitCross) * OVERVIEW_ZOOM_OUT;
  return { distance, height: distance * 0.1 };
}

/** Space taken by the info panel, in px, matching the CSS in ui.css. */
export function getPanelMetrics(width, height, mode = 'info') {
  const sheet = width <= SHEET_BREAKPOINT;
  if (mode === 'surface') {
    if (sheet) return { sheet, panelW: 0, sheetH: height * 0.46 };
    return { sheet, panelW: Math.min(384, width * 0.34) + 20, sheetH: 0 };
  }
  if (sheet) return { sheet, panelW: 0, sheetH: height * 0.5 };
  return { sheet, panelW: Math.min(448, width * 0.38) + 20, sheetH: 0 };
}

/** Camera distance at which the whole flat map (2:1) fits in the free part of the screen. */
export function computeMapDistance(planet, width, height) {
  const tanH = Math.tan(MathUtils.degToRad(FOV / 2));
  const aspect = width / height;
  const { sheet, panelW, sheetH } = getPanelMetrics(width, height, 'surface');
  const fx = sheet ? 1 : (width - panelW) / width;
  const fy = sheet ? (height - sheetH - 56) / height : (height - 84) / height;
  const halfW = Math.PI * planet.radius;
  return Math.max(halfW / (0.95 * fx * tanH * aspect), halfW / 2 / (0.92 * fy * tanH));
}

/** Camera distance at which the planet fills the free (panel-less) part of the screen nicely. */
export function computeFocusDistance(planet, width, height) {
  const tanH = Math.tan(MathUtils.degToRad(FOV / 2));
  const aspect = width / height;
  const { sheet, panelW, sheetH } = getPanelMetrics(width, height);
  const fx = sheet ? 1 : (width - panelW) / width;
  const fy = sheet ? (height - sheetH - 56) / height : 1;
  const halfW = planet.rings ? planet.radius * RING_OUTER : planet.radius;
  const dV = planet.radius / (0.6 * fy * tanH);
  const dW = halfW / (0.82 * fx * tanH * aspect);
  return Math.max(dV, dW, planet.radius * 3.2);
}
