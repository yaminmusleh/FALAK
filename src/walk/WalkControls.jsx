import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { FOV } from '../scene/constants.js';
import { TERRAIN, terrainHeight, WALK_LOOK } from './terrain.js';
import { setHud, walkState } from './walkState.js';

const EYE = 1.8;

/**
 * First-person camera with noclip flight. Desktop: click to capture the mouse, WASD + Space/C + Shift.
 * Touch: drag the left half to move, the right half to look. G toggles "follow the ground".
 */
export default function WalkControls({ planetId, start }) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const look = WALK_LOOK[planetId];
  const hasGround = Boolean(TERRAIN[planetId]);

  const tmp = useMemo(() => ({ euler: new THREE.Euler(0, 0, 0, 'YXZ'), fwd: new THREE.Vector3(), right: new THREE.Vector3(), wish: new THREE.Vector3(), vel: new THREE.Vector3() }), []);

  // spawn: where you clicked on the map picks the region you land in
  useEffect(() => {
    const x0 = (start?.u ?? 0.5) * 8000, z0 = (start?.v ?? 0.5) * 8000;
    const w = walkState;
    w.pos.x = x0; w.pos.z = z0; w.pos.y = hasGround ? terrainHeight(planetId, x0, z0) + EYE + 1.5 : 0;
    w.yaw = 0.6; w.pitch = -0.1; tmp.vel.set(0, 0, 0);
    setHud({ locked: false, ground: false });
    camera.fov = 70; camera.updateProjectionMatrix();
    return () => {
      camera.fov = FOV; camera.updateProjectionMatrix();
      if (document.pointerLockElement) document.exitPointerLock();
      walkState.keys.clear(); walkState.stick = { x: 0, y: 0 }; walkState.up = walkState.down = false;
      setHud({ locked: false, ground: false });
    };
  }, [planetId, start, camera, tmp, hasGround]);

  useEffect(() => {
    const el = gl.domElement;
    const w = walkState;
    w.touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const typing = (e) => /input|textarea|select/i.test(e.target?.tagName || '');

    const kd = (e) => {
      if (typing(e)) return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', ' ', 'c', 'e', 'q', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { w.keys.add(k); e.preventDefault(); }
      if (k === 'g' && !e.repeat && hasGround) setHud({ ground: !walkState.ground });
    };
    const ku = (e) => w.keys.delete(e.key.toLowerCase());
    const lockChange = () => setHud({ locked: document.pointerLockElement === el });
    const mm = (e) => {
      if (document.pointerLockElement !== el) return;
      w.yaw -= e.movementX * 0.0022;
      w.pitch = THREE.MathUtils.clamp(w.pitch - e.movementY * 0.0022, -1.5, 1.5);
    };

    // pointer handling: mouse drag-look as a fallback, click to lock, touch sticks
    const pts = new Map();
    const down = (e) => {
      el.setPointerCapture?.(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, type: e.pointerType, side: e.clientX < window.innerWidth / 2 ? 'move' : 'look', moved: 0 });
    };
    const move = (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.moved += Math.abs(dx) + Math.abs(dy);
      p.x = e.clientX; p.y = e.clientY;
      if (p.type === 'touch') {
        if (p.side === 'move') {
          w.stick = { x: THREE.MathUtils.clamp((p.x - p.sx) / 60, -1, 1), y: THREE.MathUtils.clamp((p.y - p.sy) / 60, -1, 1) };
        } else {
          w.yaw -= dx * 0.005;
          w.pitch = THREE.MathUtils.clamp(w.pitch - dy * 0.005, -1.5, 1.5);
        }
      } else if (document.pointerLockElement !== el) {
        w.yaw -= dx * 0.004;
        w.pitch = THREE.MathUtils.clamp(w.pitch - dy * 0.004, -1.5, 1.5);
      }
    };
    const up = (e) => {
      const p = pts.get(e.pointerId);
      pts.delete(e.pointerId);
      if (!p) return;
      if (p.type === 'touch' && p.side === 'move') w.stick = { x: 0, y: 0 };
      if (p.type !== 'touch' && p.moved < 6 && document.pointerLockElement !== el) el.requestPointerLock?.();
    };

    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    document.addEventListener('pointerlockchange', lockChange);
    document.addEventListener('mousemove', mm);
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    const prev = el.style.touchAction;
    el.style.touchAction = 'none';
    el.classList.add('is-walk');
    return () => {
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      document.removeEventListener('pointerlockchange', lockChange);
      document.removeEventListener('mousemove', mm);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.style.touchAction = prev;
      el.classList.remove('is-walk');
    };
  }, [gl, hasGround]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const w = walkState, k = w.keys;
    const { euler, fwd, right, wish, vel } = tmp;

    euler.set(w.pitch, w.yaw, 0);
    camera.quaternion.setFromEuler(euler);
    fwd.set(0, 0, -1).applyQuaternion(camera.quaternion);
    right.set(1, 0, 0).applyQuaternion(camera.quaternion);

    let f = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0) - w.stick.y;
    const r = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0) + w.stick.x;
    let v = (k.has(' ') || k.has('e') || w.up ? 1 : 0) - (k.has('c') || k.has('q') || w.down ? 1 : 0);

    wish.set(0, 0, 0);
    if (w.ground && hasGround) {
      // walking: move along the horizontal plane only
      const fh = new THREE.Vector3(fwd.x, 0, fwd.z).normalize();
      wish.addScaledVector(fh, f).addScaledVector(right, r);
      v = 0;
    } else {
      wish.addScaledVector(fwd, f).addScaledVector(right, r);
      wish.y += v;
    }
    if (wish.lengthSq() > 1) wish.normalize();
    const speed = look.speed * (k.has('shift') ? 5 : 1) * (w.ground ? 0.35 : 1);
    wish.multiplyScalar(speed);
    vel.lerp(wish, 1 - Math.exp(-7 * dt));
    w.pos.x += vel.x * dt; w.pos.y += vel.y * dt; w.pos.z += vel.z * dt;

    if (w.ground && hasGround) {
      const gy = terrainHeight(planetId, w.pos.x, w.pos.z) + EYE;
      w.pos.y = THREE.MathUtils.damp(w.pos.y, gy, 12, dt);
    }
    camera.position.set(w.pos.x, w.pos.y, w.pos.z);
  });

  return null;
}
