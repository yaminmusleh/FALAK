import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { PLANETS } from '../data/planets.js';
import { FOV, focusStore } from './constants.js';
import { computeFocusDistance, computeMapDistance, getPanelMetrics } from './layout.js';
import { mapCtl, resetMap } from './mapCtl.js';

const APPROACH = new THREE.Vector3(-0.32, 0.18, 1).normalize(); // lit side, slightly above
const byId = Object.fromEntries(PLANETS.map((p) => [p.id, p]));
const TAN_H = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const clamp01 = (x) => Math.min(1, Math.max(0, x));

/**
 * Overview camera, the cinematic planet focus (t) and the dive into the surface (s).
 * s runs 0 -> 1 through a GSAP tween: first the camera dives towards the planet, then the globe
 * unwraps into a flat map while the camera settles in front of it. Everything is a real camera move.
 */
export default function CameraRig({ overview, positions, ready, selectedId, surfaceActive, walk, dir, onArrive, onReturn, onSurfaceArrive, onSurfaceExit }) {
  const camera = useThree((s) => s.camera);
  const pointer = useThree((s) => s.pointer);
  const size = useThree((s) => s.size);

  const intro = useRef(0);
  const par = useRef({ x: 0, y: 0 });
  const side = useRef(dir === 'rtl' ? -1 : 1);
  const tween = useRef(null);
  const sTween = useRef(null);
  const cb = useRef({});
  cb.current = { onArrive, onReturn, onSurfaceArrive, onSurfaceExit };

  const v = useMemo(
    () => ({ from: new THREE.Vector3(), to: new THREE.Vector3(), pos: new THREE.Vector3(), look: new THREE.Vector3(), target: new THREE.Vector3(), right: new THREE.Vector3(), planet: new THREE.Vector3(), dive: new THREE.Vector3(), map: new THREE.Vector3() }),
    [],
  );

  useEffect(() => {
    tween.current?.kill();
    if (selectedId) {
      focusStore.id = selectedId;
      tween.current = gsap.to(focusStore, { t: 1, duration: 2.7, ease: 'power3.inOut', onComplete: () => cb.current.onArrive?.() });
    } else if (focusStore.id) {
      tween.current = gsap.to(focusStore, {
        t: 0, duration: 2.1, ease: 'power3.inOut',
        onComplete: () => { focusStore.id = null; cb.current.onReturn?.(); },
      });
    }
    return () => tween.current?.kill();
  }, [selectedId]);

  useEffect(() => {
    sTween.current?.kill();
    if (surfaceActive) {
      sTween.current = gsap.to(focusStore, { s: 1, duration: 4.2, ease: 'none', onComplete: () => cb.current.onSurfaceArrive?.() });
    } else if (focusStore.s > 0) {
      sTween.current = gsap.to(focusStore, {
        s: 0, duration: 3.2, ease: 'none',
        onComplete: () => { focusStore.u = 0; resetMap(true); cb.current.onSurfaceExit?.(); },
      });
    }
    return () => sTween.current?.kill();
  }, [surfaceActive]);

  useFrame((_, rawDt) => {
    if (walk) {
      if (camera.view?.enabled) camera.clearViewOffset();
      return; // first-person controls own the camera
    }
    const dt = Math.min(rawDt, 0.05);
    if (ready) intro.current = Math.min(1, intro.current + dt / 3.6);
    const e = 1 - Math.pow(1 - intro.current, 3);
    const k = 1 + 0.35 * (1 - e);
    const t = focusStore.t;
    const s = focusStore.s;

    par.current.x = THREE.MathUtils.damp(par.current.x, pointer.x, 2.2, dt);
    par.current.y = THREE.MathUtils.damp(par.current.y, pointer.y, 2.2, dt);
    const pf = (1 - 0.75 * t) * (1 - s);

    // overview pose
    v.from.set(par.current.x * overview.distance * 0.025 * pf, overview.height * k + par.current.y * overview.distance * 0.015 * pf, overview.distance * k);
    v.look.set(par.current.x * 0.4 * pf, par.current.y * 0.2 * pf, 0);

    let dive = 0, un = 0;
    if (focusStore.id && t > 0) {
      const planet = byId[focusStore.id];
      v.planet.fromArray(positions[focusStore.id]);
      const d = computeFocusDistance(planet, size.width, size.height);
      v.to.copy(v.planet).addScaledVector(APPROACH, d);
      v.to.x += par.current.x * 0.35 * (1 - s);
      v.to.y += par.current.y * 0.2 * (1 - s);

      v.pos.lerpVectors(v.from, v.to, t);
      const arc = Math.sin(Math.PI * t);
      v.right.set(1, 0, 0);
      v.pos.addScaledVector(v.right, arc * 0.1 * overview.distance * -Math.sign(v.planet.x || 1));
      v.pos.y += arc * 0.05 * overview.distance;
      v.target.lerpVectors(v.look, v.planet, t);

      if (s > 0) {
        dive = ease(clamp01(s / 0.42));
        un = ease(clamp01((s - 0.3) / 0.7));
        const mapD = computeMapDistance(planet, size.width, size.height);
        // map state shared with the input handlers
        const c = mapCtl;
        c.baseD = mapD; c.mapW = 2 * Math.PI * planet.radius; c.tanH = TAN_H; c.aspect = size.width / size.height;
        c.w = size.width; c.h = size.height;
        if (s > 0.999) {
          c.zoom = THREE.MathUtils.damp(c.zoom, c.tZoom, 9, dt);
          c.panX = THREE.MathUtils.damp(c.panX, c.tPanX, 12, dt);
          c.panY = THREE.MathUtils.damp(c.panY, c.tPanY, 12, dt);
        }
        v.dive.copy(v.planet).addScaledVector(APPROACH, Math.max(planet.radius * 1.6, planet.radius + 0.45));
        v.map.set(v.planet.x + c.panX, v.planet.y + c.panY, v.planet.z + mapD / c.zoom);
        v.pos.lerp(v.dive, dive);
        v.pos.lerp(v.map, un);
        v.target.set(v.planet.x + c.panX * un, v.planet.y + c.panY * un, v.planet.z);
      }
      camera.position.copy(v.pos);
      camera.lookAt(v.target);
    } else {
      camera.position.copy(v.from);
      camera.lookAt(v.look);
    }
    focusStore.u = un;

    // Shift the subject into the free part of the screen (panel side flips with the language direction)
    side.current = THREE.MathUtils.damp(side.current, dir === 'rtl' ? -1 : 1, 5, dt);
    if (t > 0.0005) {
      const mi = getPanelMetrics(size.width, size.height, 'info');
      const ms = getPanelMetrics(size.width, size.height, 'surface');
      const ox = ((mi.sheet ? 0 : (mi.panelW / 2) * side.current) * t * (1 - dive)) + (ms.sheet ? 0 : (ms.panelW / 2) * side.current) * un;
      const oy = ((mi.sheet ? mi.sheetH / 2 - 20 : 0) * t * (1 - dive)) + (ms.sheet ? ms.sheetH / 2 - 28 : 0) * un;
      mapCtl.ox = ox; mapCtl.oy = oy;
      camera.setViewOffset(size.width, size.height, ox, oy, size.width, size.height);
    } else if (camera.view?.enabled) {
      camera.clearViewOffset();
    }
  });

  return null;
}
