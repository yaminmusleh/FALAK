import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import { createGlowMaterial } from './glowMaterial.js';

/** Soft white outline that fades in on hover. Costs nothing while hidden. */
export default function HoverRim({ radius, active }) {
  const mesh = useRef();
  const material = useMemo(
    () => createGlowMaterial({ color: '#d6e6ff', intensity: 0, power: 2.4, mode: 'rim', sunInfluence: 0.35 }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, dt) => {
    const u = material.uniforms.uIntensity;
    const target = active ? 1.15 : 0;
    if (Math.abs(u.value - target) > 0.002) u.value = MathUtils.damp(u.value, target, 9, Math.min(dt, 0.05));
    if (mesh.current) mesh.current.visible = u.value > 0.01;
  });

  return (
    <mesh ref={mesh} scale={1.03} visible={false} raycast={() => null} renderOrder={3}>
      <sphereGeometry args={[radius, 64, 48]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}
