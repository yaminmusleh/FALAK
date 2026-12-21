import { useMemo } from 'react';
import { useThree } from '@react-three/fiber';
import { PLANETS } from '../data/planets.js';
import { SUN_DIR } from './constants.js';
import { computeLayout, computeOverview } from './layout.js';
import { useTextureProgress } from '../textures/textureService.js';
import Starfield from './Starfield.jsx';
import Nebula from './Nebula.jsx';
import Planet from './Planet.jsx';
import CameraRig from './CameraRig.jsx';
import MapControls from './MapControls.jsx';
import WalkControls from '../walk/WalkControls.jsx';
import WalkWorld from '../walk/WalkWorld.jsx';

const SUN_POSITION = SUN_DIR.clone().multiplyScalar(120).toArray();

/**
 * The 3D world. It knows nothing about React context or translations: the UI layer
 * passes pre-translated `labels`, which keeps the scene and the interface separate.
 */
export default function SpaceScene({ labels, continents, quality, phase, selectedId, surfaceActive, selMat, marker, walkStart, dir, onSelect, onHover, onPick, onArrive, onReturn, onSurfaceArrive, onSurfaceExit }) {
  const size = useThree((s) => s.size);
  const { ready } = useTextureProgress();

  const walking = phase === 'walk';
  const aspect = size.width / size.height;
  const portrait = aspect < 0.95;
  const layout = useMemo(() => computeLayout(PLANETS, portrait), [portrait]);
  const overview = useMemo(() => computeOverview(layout, aspect, portrait), [layout, aspect, portrait]);
  const planetQuality = useMemo(
    () => ({ segments: quality.segments, minHitRadius: portrait ? 0.75 : 0.6 }),
    [quality.segments, portrait],
  );

  return (
    <>
      {walking && <WalkWorld planetId={selectedId} quality={quality} />}
      {walking && <WalkControls planetId={selectedId} start={walkStart} />}
      <group visible={!walking}>
      <Nebula octaves={quality.nebulaOctaves} />
      <Starfield count={quality.stars} />

      <ambientLight intensity={0.05} />
      <directionalLight position={SUN_POSITION} intensity={3.4} color="#fff4e6" />

      {PLANETS.map((p) => (
        <Planet
          key={p.id}
          data={p}
          position={layout.positions[p.id]}
          label={labels[p.id]}
          quality={planetQuality}
          interactive={phase === 'overview'}
          isSelected={selectedId === p.id}
          surfaceOn={surfaceActive || phase === 'fromSurface'}
          surfaceReady={phase === 'surface'}
          selMat={selMat}
          marker={marker}
          continents={continents}
          onPick={onPick}
          onSelect={onSelect}
          onHover={onHover}
        />
      ))}

      </group>
      <MapControls active={phase === 'surface'} />
      <CameraRig overview={overview} positions={layout.positions} ready={ready} selectedId={selectedId} surfaceActive={surfaceActive} walk={walking} dir={dir} onArrive={onArrive} onReturn={onReturn} onSurfaceArrive={onSurfaceArrive} onSurfaceExit={onSurfaceExit} />
    </>
  );
}
