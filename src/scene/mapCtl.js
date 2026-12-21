// Shared, mutable state for the flat surface map (pan / zoom). Read every frame by the camera rig;
// written by the input handlers and the on-screen zoom buttons. Kept outside React on purpose.
const c = {
  zoom: 1, tZoom: 1, panX: 0, panY: 0, tPanX: 0, tPanY: 0,
  mapW: 1, baseD: 1, ox: 0, oy: 0, tanH: 1, aspect: 1, w: 1, h: 1,
  MAX_ZOOM: 6,
};
export const mapCtl = c;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function resetMap(hard = false) {
  c.tZoom = 1; c.tPanX = 0; c.tPanY = 0;
  if (hard) { c.zoom = 1; c.panX = 0; c.panY = 0; }
}

function clampPan() {
  const d = c.baseD / c.tZoom;
  const visW = 2 * d * c.tanH * c.aspect, visH = 2 * d * c.tanH;
  const mapH = c.mapW / 2;
  const mx = Math.max(0, c.mapW / 2 - visW / 2 + c.mapW * 0.08);
  const my = Math.max(0, mapH / 2 - visH / 2 + mapH * 0.08);
  c.tPanX = clamp(c.tPanX, -mx, mx);
  c.tPanY = clamp(c.tPanY, -my, my);
}

/** Zoom by `factor`, keeping the map point under (px,py) fixed (px,py in canvas pixels; omit for centre). */
export function zoomAt(factor, px, py) {
  const next = clamp(c.tZoom * factor, 1, c.MAX_ZOOM);
  if (next === c.tZoom) return;
  const d0 = c.baseD / c.tZoom, d1 = c.baseD / next;
  if (px != null) {
    const fx = (px + c.ox - c.w / 2) / c.w, fy = -(py + c.oy - c.h / 2) / c.h;
    const w0 = 2 * d0 * c.tanH * c.aspect, h0 = 2 * d0 * c.tanH, w1 = 2 * d1 * c.tanH * c.aspect, h1 = 2 * d1 * c.tanH;
    c.tPanX += fx * (w0 - w1);
    c.tPanY += fy * (h0 - h1);
  }
  c.tZoom = next;
  clampPan();
}

export function panByPixels(dx, dy) {
  const wpp = (2 * (c.baseD / c.tZoom) * c.tanH * c.aspect) / c.w; // world units per pixel
  c.tPanX -= dx * wpp;
  c.tPanY += dy * wpp;
  clampPan();
}

/** Fly the map view into the point (u, v) of the map (0..1), e.g. just before landing. */
export function focusMapAt(u, v, zoom = 6) {
  c.tZoom = clamp(zoom, 1, c.MAX_ZOOM);
  c.tPanX = (u - 0.5) * c.mapW;
  c.tPanY = (v - 0.5) * (c.mapW / 2);
  clampPan();
}
