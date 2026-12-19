import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { PLANETS } from '../data/planets.js';
import { focusStore } from './constants.js';
import { computeFocusDistance, getPanelMetrics } from './layout.js';

const APPROACH = new THREE.Vector3(-0.32, 0.18, 1).normalize(); // lit side, slightly above
const byId = Object.fromEntries(PLANETS.map((p) => [p.id, p]));

/**
 * Overview camera (intro dolly + pointer parallax) and the cinematic planet focus.
 * `t` runs 0 (overview) -> 1 (focused) through a GSAP tween; the camera pose is a blend of the
 * two poses with a gentle sideways arc, so the move is a real camera flight, never a CSS zoom.
 */
export default function CameraRig({ overview, positions, ready, selectedId, dir, onArrive, onReturn }) {
  const camera = useThree((s) => s.camera);
  const pointer = useThree((s) => s.pointer);
  const size = useThree((s) => s.size);

  const intro = useRef(0);
  const par = useRef({ x: 0, y: 0 });
  const side = useRef(dir === 'rtl' ? -1 : 1);
  const tween = useRef(null);
  const cb = useRef({ onArrive, onReturn });
  cb.current = { onArrive, onReturn };

  const v = useMemo(
    () => ({ from: new THREE.Vector3(), to: new THREE.Vector3(), pos: new THREE.Vector3(), look: new THREE.Vector3(), target: new THREE.Vector3(), right: new THREE.Vector3(), planet: new THREE.Vector3() }),
    [],
  );

  useEffect(() => {
    tween.current?.kill();
    if (selectedId) {
      focusStore.id = selectedId;
      tween.current = gsap.to(focusStore, { t: 1, duration: 2.7, ease: 'power3.inOut', onComplete: () => cb.current.onArrive?.() });
    } else if (focusStore.id) {
      tween.current = gsap.to(focusStore, {
        t: 0,
        duration: 2.1,
        ease: 'power3.inOut',
        onComplete: () => { focusStore.id = null; cb.current.onReturn?.(); },
      });
    }
    return () => tween.current?.kill();
  }, [selectedId]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    if (ready) intro.current = Math.min(1, intro.current + dt / 3.6);
    const e = 1 - Math.pow(1 - intro.current, 3);
    const k = 1 + 0.35 * (1 - e);
    const t = focusStore.t;

    par.current.x = THREE.MathUtils.damp(par.current.x, pointer.x, 2.2, dt);
    par.current.y = THREE.MathUtils.damp(par.current.y, pointer.y, 2.2, dt);
    const pf = 1 - 0.75 * t;

    // overview pose
    v.from.set(par.current.x * overview.distance * 0.025 * pf, overview.height * k + par.current.y * overview.distance * 0.015 * pf, overview.distance * k);
    v.look.set(par.current.x * 0.4 * pf, par.current.y * 0.2 * pf, 0);

    if (focusStore.id && t > 0) {
      const planet = byId[focusStore.id];
      v.planet.fromArray(positions[focusStore.id]);
      const d = computeFocusDistance(planet, size.width, size.height);
      v.to.copy(v.planet).addScaledVector(APPROACH, d);
      v.to.x += par.current.x * 0.35;
      v.to.y += par.current.y * 0.2;

      v.pos.lerpVectors(v.from, v.to, t);
      // a soft sideways + upward arc during the flight
      const arc = Math.sin(Math.PI * t);
      v.right.set(1, 0, 0);
      v.pos.addScaledVector(v.right, arc * 0.1 * overview.distance * (focusStore.id ? 1 : 0) * -Math.sign(v.planet.x || 1));
      v.pos.y += arc * 0.05 * overview.distance;
      v.target.lerpVectors(v.look, v.planet, t);
      camera.position.copy(v.pos);
      camera.lookAt(v.target);
    } else {
      camera.position.copy(v.from);
      camera.lookAt(v.look);
    }

    // Shift the planet into the free half of the screen (panel side flips with the language direction)
    side.current = THREE.MathUtils.damp(side.current, dir === 'rtl' ? -1 : 1, 5, dt);
    if (t > 0.0005) {
      const m = getPanelMetrics(size.width, size.height);
      const ox = m.sheet ? 0 : (m.panelW / 2) * side.current * t;
      const oy = m.sheet ? (m.sheetH / 2 - 20) * t : 0;
      camera.setViewOffset(size.width, size.height, ox, oy, size.width, size.height);
    } else if (camera.view?.enabled) {
      camera.clearViewOffset();
    }
  });

  return null;
}
