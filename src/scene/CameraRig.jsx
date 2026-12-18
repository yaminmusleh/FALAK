import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Stage 1: overview camera with a slow cinematic dolly-in once the planets are ready,
 * plus a very gentle pointer parallax. Stage 2 will add planet focus moves here.
 */
export default function CameraRig({ overview, ready }) {
  const camera = useThree((s) => s.camera);
  const pointer = useThree((s) => s.pointer);
  const intro = useRef(0);
  const parallax = useRef({ x: 0, y: 0 });
  const look = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    if (ready) intro.current = Math.min(1, intro.current + dt / 3.6);
    const eased = 1 - Math.pow(1 - intro.current, 3);
    const k = 1 + 0.45 * (1 - eased);

    parallax.current.x = THREE.MathUtils.damp(parallax.current.x, pointer.x, 2.2, dt);
    parallax.current.y = THREE.MathUtils.damp(parallax.current.y, pointer.y, 2.2, dt);

    camera.position.set(
      parallax.current.x * overview.distance * 0.025,
      overview.height * k + parallax.current.y * overview.distance * 0.015,
      overview.distance * k,
    );
    look.set(parallax.current.x * 0.4, parallax.current.y * 0.2, 0);
    camera.lookAt(look);
  });

  return null;
}
