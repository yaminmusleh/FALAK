import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { PLANETS } from './data/planets.js';
import { sound } from './audio/soundEngine.js';
import { useI18n } from './i18n/index.jsx';
import { detectQuality, hasWebGL } from './quality.js';
import { FOV } from './scene/constants.js';
import SpaceScene from './scene/SpaceScene.jsx';
import { startTextureGeneration, usePlanetTextures, useTextureProgress } from './textures/textureService.js';
import BackButton from './ui/BackButton.jsx';
import Header from './ui/Header.jsx';
import Hint from './ui/Hint.jsx';
import InfoPanel from './ui/InfoPanel.jsx';
import LanguageSwitcher from './ui/LanguageSwitcher.jsx';
import LoadingScreen from './ui/LoadingScreen.jsx';
import MapZoomControls from './ui/MapZoomControls.jsx';
import SoundToggle from './ui/SoundToggle.jsx';
import SurfacePanel from './ui/SurfacePanel.jsx';

const CONTINENT_KEYS = ['northAmerica', 'southAmerica', 'europe', 'africa', 'asia', 'oceania', 'antarctica'];

export default function App() {
  const { t, dir } = useI18n();
  const quality = useMemo(detectQuality, []);
  const webgl = useMemo(hasWebGL, []);
  const [maxDpr, setMaxDpr] = useState(quality.maxDpr);
  const { ready, realEarth } = useTextureProgress();

  // phase: overview -> entering -> focused -> toSurface -> surface -> fromSurface -> focused -> leaving -> overview
  const [phase, setPhase] = useState('overview');
  const [selected, setSelected] = useState(null); // camera target (null = overview)
  const [shownId, setShownId] = useState(null); // content kept in the panels while they animate out
  const [selMat, setSelMat] = useState(null); // selected material index on the surface map
  const [marker, setMarker] = useState(null); // {u, v} where the user last clicked
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const shownTex = usePlanetTextures(shownId);

  useEffect(() => {
    if (webgl) startTextureGeneration(quality);
  }, [webgl, quality]);

  // The first user gesture anywhere unlocks audio (browsers block sound before that).
  useEffect(() => {
    const unlock = () => sound.unlock();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  const handleSelect = useCallback((id) => {
    if (phaseRef.current !== 'overview') return;
    sound.unlock();
    sound.play('select', id);
    setSelected(id);
    setShownId(id);
    setSelMat(null);
    setMarker(null);
    setPhase('entering');
  }, []);

  const handleExplore = useCallback(() => {
    if (phaseRef.current !== 'focused') return;
    sound.play('dive');
    setTimeout(() => sound.play('unwrap'), 1500);
    setPhase('toSurface');
  }, []);

  const leaveSurface = useCallback(() => {
    sound.play('back');
    setSelMat(null);
    setMarker(null);
    setPhase('fromSurface');
  }, []);

  const handleBack = useCallback(() => {
    const p = phaseRef.current;
    if (p === 'surface' || p === 'toSurface') return leaveSurface();
    if (p === 'focused' || p === 'entering') {
      sound.play('back');
      setSelected(null);
      setPhase('leaving');
    }
    return undefined;
  }, [leaveSurface]);

  const handleArrive = useCallback(() => {
    setPhase((p) => (p === 'entering' ? 'focused' : p));
    sound.play('arrive');
  }, []);
  const handleReturn = useCallback(() => setPhase('overview'), []);
  const handleSurfaceArrive = useCallback(() => {
    setPhase((p) => (p === 'toSurface' ? 'surface' : p));
    sound.play('arrive');
  }, []);
  const handleSurfaceExit = useCallback(() => setPhase((p) => (p === 'fromSurface' ? 'focused' : p)), []);
  const handleHover = useCallback(() => sound.play('hover'), []);

  const handlePick = useCallback(({ id, u, v }) => {
    setSelMat(id);
    setMarker({ u, v });
    sound.play('pick', id);
  }, []);
  const handleChip = useCallback((i) => {
    setSelMat(i);
    setMarker(null);
    if (i != null) sound.play('pick', i);
  }, []);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && handleBack();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleBack]);

  // All translation happens here, in the UI layer; the 3D scene only receives plain strings.
  const labels = useMemo(
    () =>
      Object.fromEntries(
        PLANETS.map((p) => [p.id, { name: t(`planets.${p.id}.name`), classification: t(`classification.${p.kind}`) }]),
      ),
    [t],
  );
  const continents = useMemo(
    () => (realEarth ? Object.fromEntries(CONTINENT_KEYS.map((k) => [k, t(`continents.${k}`)])) : null),
    [t, realEarth],
  );

  if (!webgl) {
    return (
      <div className="fallback">
        <p>{t('ui.noWebgl')}</p>
        <LanguageSwitcher />
      </div>
    );
  }

  const inOverview = phase === 'overview';
  const onMap = phase === 'surface';
  const inFocus = ['entering', 'focused', 'toSurface', 'surface', 'fromSurface'].includes(phase);
  const surfaceActive = phase === 'toSurface' || phase === 'surface';

  return (
    <>
      <div className="stage">
        <Canvas
          dpr={[1, maxDpr]}
          camera={{ fov: FOV, near: 0.1, far: 5000, position: [0, 3, 40] }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => gl.setClearColor('#020308')}
          aria-label={t('ui.title')}
        >
          <PerformanceMonitor onDecline={() => setMaxDpr((d) => Math.max(1, d - 0.5))} />
          <SpaceScene
            labels={labels}
            continents={continents}
            quality={quality}
            phase={phase}
            selectedId={selected}
            surfaceActive={surfaceActive}
            selMat={selMat}
            marker={marker}
            dir={dir}
            onSelect={handleSelect}
            onHover={handleHover}
            onPick={handlePick}
            onArrive={handleArrive}
            onReturn={handleReturn}
            onSurfaceArrive={handleSurfaceArrive}
            onSurfaceExit={handleSurfaceExit}
          />
        </Canvas>
      </div>

      <div className={`ui${ready ? ' is-ready' : ''}`}>
        <header className="ui__top">
          <div className="ui__topstart">
            <div className={`brand-wrap${inOverview ? '' : ' is-hidden'}`}>
              <Header />
            </div>
            <BackButton onClick={handleBack} visible={inFocus} label={surfaceActive ? t('ui.backToPlanet') : undefined} />
          </div>
          <div className="ui__controls">
            <SoundToggle />
            <LanguageSwitcher />
          </div>
        </header>
        <div className={`hint-wrap${inOverview || onMap ? '' : ' is-hidden'}${onMap ? ' hint-wrap--map' : ''}`}>
          <Hint mode={onMap ? 'map' : 'overview'} />
        </div>
      </div>

      <MapZoomControls visible={onMap} />
      <InfoPanel planetId={shownId} open={phase === 'focused'} canExplore={Boolean(shownTex?.mat)} onExplore={handleExplore} />
      <SurfacePanel planetId={shownId} open={onMap} selMat={selMat} onSelect={handleChip} realEarth={realEarth} />
      <LoadingScreen />
    </>
  );
}
