import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, useCursor } from '@react-three/drei';
import * as THREE from 'three';
import { PITCH, SUN_DIR, focusStore } from './constants.js';
import { usePlanetTextures } from '../textures/textureService.js';
import { getRingTexture, RING_INNER, RING_OUTER } from '../textures/ringTexture.js';
import Atmosphere from './Atmosphere.jsx';
import HoverRim from './HoverRim.jsx';
import SaturnRings from './SaturnRings.jsx';
import { createRingShadowPatch } from './ringShadow.js';

const Z_AXIS = new THREE.Vector3(0, 0, 1);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const noRaycast = () => null;

/** Darkens everything belonging to one planet (k=1 normal, k->0 black). Original values are remembered. */
function applyDim(root, k) {
  root.traverse((o) => {
    const m = o.material;
    if (!m) return;
    const d = (m.userData.dim ??= {});
    if (m.isShaderMaterial) {
      const key = m.userData.dimKey;
      if (!key) return;
      d.base ??= m.uniforms[key].value;
      m.uniforms[key].value = d.base * k;
    } else if (m.color) {
      d.color ??= m.color.clone();
      m.color.copy(d.color).multiplyScalar(k);
    }
  });
}

function Planet({ data, position, label, quality, interactive, onSelect, onHover }) {
  const tex = usePlanetTextures(data.id);
  const [hovered, setHovered] = useState(false);
  useCursor(hovered);

  const root = useRef();
  const lastDim = useRef(0);
  const body = useRef();
  const clouds = useRef();
  const tilt = THREE.MathUtils.degToRad(data.tilt);
  const hitRadius = Math.max(data.radius * 1.25, quality.minHitRadius);
  const centerVec = useMemo(() => new THREE.Vector3(...position), [position]);

  // Saturn: ring texture + analytic ring shadow on the globe
  const ringTexture = useMemo(() => (data.rings ? getRingTexture() : null), [data.rings]);
  const shadowProps = useMemo(() => {
    if (!data.rings) return {};
    const normal = new THREE.Vector3(0, 1, 0).applyAxisAngle(Z_AXIS, tilt).applyAxisAngle(X_AXIS, PITCH);
    return {
      onBeforeCompile: createRingShadowPatch({
        ringTexture,
        center: centerVec,
        normal,
        sunDir: SUN_DIR.clone(),
        inner: RING_INNER * data.radius,
        outer: RING_OUTER * data.radius,
      }),
      customProgramCacheKey: () => 'ring-shadow',
    };
  }, [data.rings, data.radius, tilt, ringTexture, centerVec]);

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05);
    if (body.current) body.current.rotation.y += data.spin * d;
    if (clouds.current) clouds.current.rotation.y += data.spin * 1.12 * d;

    // while another planet is focused, fade this one out (and hide it entirely once fully dimmed)
    const dim = focusStore.id && focusStore.id !== data.id ? focusStore.t : 0;
    if (dim !== lastDim.current && root.current) {
      lastDim.current = dim;
      root.current.visible = dim < 0.985;
      if (root.current.visible) applyDim(root.current, 1 - dim * 0.93);
    }
  });

  useEffect(() => { if (!interactive) setHovered(false); }, [interactive]);

  const seg = quality.segments;

  return (
    <group
      ref={root}
      position={position}
      onPointerOver={interactive ? (e) => { e.stopPropagation(); setHovered(true); onHover?.(data.id); } : undefined}
      onPointerOut={interactive ? () => setHovered(false) : undefined}
      onClick={interactive ? (e) => { e.stopPropagation(); onSelect?.(data.id); } : undefined}
    >
      <group rotation={[PITCH, 0, 0]}>
        <group rotation={[0, 0, tilt]}>
          <mesh ref={body}>
            <sphereGeometry args={[data.radius, seg, Math.round(seg * 0.66)]} />
            <meshStandardMaterial
              key={tex?.color ? 'textured' : 'flat'}
              color={tex?.color ? '#ffffff' : data.fallback}
              map={tex?.color ?? null}
              bumpMap={tex?.bump ?? null}
              bumpScale={data.bumpScale ?? 1}
              roughnessMap={tex?.rough ?? null}
              roughness={tex?.rough ? 1 : 0.92}
              metalness={0}
              {...shadowProps}
            />
          </mesh>
          {data.clouds && tex?.clouds && (
            <mesh ref={clouds} scale={1.008} raycast={noRaycast} renderOrder={1}>
              <sphereGeometry args={[data.radius, seg, Math.round(seg * 0.66)]} />
              <meshStandardMaterial map={tex.clouds} transparent depthWrite={false} roughness={1} metalness={0} />
            </mesh>
          )}
          {data.rings && <SaturnRings radius={data.radius} texture={ringTexture} center={centerVec} sunDir={SUN_DIR} />}
        </group>
      </group>

      {data.atmosphere && <Atmosphere radius={data.radius} config={data.atmosphere} />}
      <HoverRim radius={data.radius} active={hovered} />

      {/* Generous invisible hit area: easier to select, especially on touch screens */}
      <mesh>
        <sphereGeometry args={[hitRadius, 16, 12]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>

      {hovered && interactive && (
        <Html center position={[0, hitRadius + 0.55, 0]} zIndexRange={[20, 0]} style={{ pointerEvents: 'none' }}>
          <div className="planet-label">
            <span className="planet-label__name">{label.name}</span>
            <span className="planet-label__class">{label.classification}</span>
            <span className="planet-label__tick" />
          </div>
        </Html>
      )}
    </group>
  );
}

export default memo(Planet);
