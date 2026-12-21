import { useSyncExternalStore } from 'react';

// Shared first-person state: written by the controls every frame, read by the world's shaders and the HUD.
export const walkState = {
  pos: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0,
  locked: false, ground: false, touch: false,
  keys: new Set(), stick: { x: 0, y: 0 }, up: false, down: false,
};

let hud = { locked: false, ground: false };
const listeners = new Set();
export function setHud(patch) {
  const next = { ...hud, ...patch };
  if (next.locked === hud.locked && next.ground === hud.ground) return;
  hud = next;
  walkState.locked = hud.locked; walkState.ground = hud.ground;
  listeners.forEach((l) => l());
}
export const useWalkHud = () => useSyncExternalStore((fn) => (listeners.add(fn), () => listeners.delete(fn)), () => hud);
