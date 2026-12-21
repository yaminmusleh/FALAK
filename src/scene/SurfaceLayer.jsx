import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { FOV } from './constants.js';
import { mapCtl } from './mapCtl.js';

// Real continent centres (longitude, latitude). Only continents are labelled: no countries, no borders.
const CONTINENTS = [
  ['northAmerica', -102, 46], ['southAmerica', -60, -14], ['europe', 15, 54], ['africa', 20, 6],
  ['asia', 90, 46], ['oceania', 134, -24], ['antarctica', 20, -79],
];

function ContinentLabel({ text, x, y }) {
  const el = useRef();
  useFrame(() => {
    if (el.current) el.current.style.opacity = String(1 - THREE.MathUtils.smoothstep(mapCtl.zoom, 2.4, 3.8));
  });
  return (
    <Html position={[x, y, 0.05]} center zIndexRange={[15, 0]} style={{ pointerEvents: 'none' }}>
      <div ref={el} className="continent-label">{text}</div>
    </Html>
  );
}

/**
 * Lives in the planet's local space (flat once unwrapped): an invisible picking plane,
 * the "you clicked here" marker, and (Earth only) continent names.
 */
export default function SurfaceLayer({ radius, active, matData, matW, matH, marker, continents, onPick }) {
  const W = 2 * Math.PI * radius, H = Math.PI * radius;
  const markerRef = useRef();
  const camera = useThree((s) => s.camera);
  const tanH = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

  useFrame(({ clock }) => {
    const m = markerRef.current;
    if (!m) return;
    m.visible = Boolean(marker) && active;
    if (!m.visible) return;
    const d = Math.abs(camera.position.z - m.parent.getWorldPosition(new THREE.Vector3()).z) || 1;
    const size = d * tanH * 0.045; // constant on-screen size whatever the zoom
    const pulse = 1 + 0.18 * Math.sin(clock.elapsedTime * 4);
    m.scale.setScalar(size * pulse);
  });

  const markerGeo = useMemo(() => new THREE.RingGeometry(0.72, 1, 48), []);
  const dotGeo = useMemo(() => new THREE.CircleGeometry(0.2, 24), []);

  const handleClick = (e) => {
    if (!active || e.delta > 6 || !e.uv) return;
    e.stopPropagation();
    const u = e.uv.x, v = e.uv.y;
    const ix = Math.min(matW - 1, Math.floor(u * matW)), iy = Math.min(matH - 1, Math.floor(v * matH));
    onPick?.({ id: matData[iy * matW + ix], u, v });
  };

  return (
    <group>
      {active && (
        <mesh onClick={handleClick}>
          <planeGeometry args={[W, H]} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
      )}

      <group ref={markerRef} visible={false} position={marker ? [(marker.u - 0.5) * W, (marker.v - 0.5) * H, 0.04] : [0, 0, 0]} renderOrder={20}>
        <mesh geometry={markerGeo} raycast={() => null}>
          <meshBasicMaterial color="#8fe0ff" transparent depthTest={false} toneMapped={false} />
        </mesh>
        <mesh geometry={dotGeo} raycast={() => null}>
          <meshBasicMaterial color="#ffffff" transparent depthTest={false} toneMapped={false} />
        </mesh>
      </group>

      {active && continents && CONTINENTS.map(([key, lon, lat]) => (
        <ContinentLabel key={key} text={continents[key]} x={(lon / 360) * W} y={(lat / 180) * H} />
      ))}
    </group>
  );
}
