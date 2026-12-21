import { useEffect, useMemo } from 'react';
import { createGlowMaterial } from './glowMaterial.js';

const SHELL = 1.22;
const EDGE = Math.sqrt(1 - 1 / (SHELL * SHELL));
const noRaycast = () => null;

/** Soft outer halo plus a thin fresnel rim; both fade on the night side. */
export default function Atmosphere({ radius, config }) {
  const { halo, rim } = useMemo(
    () => ({
      halo: createGlowMaterial({ color: config.color, intensity: config.halo * 0.85, power: 2.6, edge: EDGE, mode: 'halo', sunInfluence: 0.85 }),
      rim: createGlowMaterial({ color: config.color, intensity: config.rim, power: 3.4, mode: 'rim', sunInfluence: 1 }),
    }),
    [config],
  );
  useMemo(() => { halo.userData.dimKey = 'uIntensity'; rim.userData.dimKey = 'uIntensity'; }, [halo, rim]);
  useEffect(() => () => { halo.dispose(); rim.dispose(); }, [halo, rim]);

  return (
    <>
      <mesh scale={SHELL} raycast={noRaycast} renderOrder={1}>
        <sphereGeometry args={[radius, 48, 32]} />
        <primitive object={halo} attach="material" />
      </mesh>
      <mesh scale={1.012} raycast={noRaycast} renderOrder={2}>
        <sphereGeometry args={[radius, 64, 48]} />
        <primitive object={rim} attach="material" />
      </mesh>
    </>
  );
}
