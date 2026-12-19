import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { PLANETS } from './data/planets.js';
import { sound } from './audio/soundEngine.js';
import { useI18n } from './i18n/index.jsx';
import { detectQuality, hasWebGL } from './quality.js';
import { FOV } from './scene/constants.js';
import SpaceScene from './scene/SpaceScene.jsx';
import { startTextureGeneration, useTextureProgress } from './textures/textureService.js';
import BackButton from './ui/BackButton.jsx';
import Header from './ui/Header.jsx';
import Hint from './ui/Hint.jsx';
import InfoPanel from './ui/InfoPanel.jsx';
import LanguageSwitcher from './ui/LanguageSwitcher.jsx';
import LoadingScreen from './ui/LoadingScreen.jsx';
import SoundToggle from './ui/SoundToggle.jsx';

export default function App() {
  const { t, dir } = useI18n();
  const quality = useMemo(detectQuality, []);
  const webgl = useMemo(hasWebGL, []);
  const [maxDpr, setMaxDpr] = useState(quality.maxDpr);
  const { ready } = useTextureProgress();

  // phase: overview -> entering -> focused -> leaving -> overview
  const [phase, setPhase] = useState('overview');
  const [selected, setSelected] = useState(null); // camera target (null = overview)
  const [shownId, setShownId] = useState(null); // content kept in the panel while it animates out
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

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
    setPhase('entering');
  }, []);

  const handleBack = useCallback(() => {
    if (phaseRef.current !== 'focused' && phaseRef.current !== 'entering') return;
    sound.play('back');
    setSelected(null);
    setPhase('leaving');
  }, []);

  const handleArrive = useCallback(() => {
    setPhase('focused');
    sound.play('arrive');
  }, []);
  const handleReturn = useCallback(() => setPhase('overview'), []);
  const handleHover = useCallback(() => sound.play('hover'), []);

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

  if (!webgl) {
    return (
      <div className="fallback">
        <p>{t('ui.noWebgl')}</p>
        <LanguageSwitcher />
      </div>
    );
  }

  const inOverview = phase === 'overview';
  const inFocus = phase === 'entering' || phase === 'focused';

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
            quality={quality}
            phase={phase}
            selectedId={selected}
            dir={dir}
            onSelect={handleSelect}
            onHover={handleHover}
            onArrive={handleArrive}
            onReturn={handleReturn}
          />
        </Canvas>
      </div>

      <div className={`ui${ready ? ' is-ready' : ''}`}>
        <header className="ui__top">
          <div className="ui__topstart">
            <div className={`brand-wrap${inOverview ? '' : ' is-hidden'}`}>
              <Header />
            </div>
            <BackButton onClick={handleBack} visible={inFocus} />
          </div>
          <div className="ui__controls">
            <SoundToggle />
            <LanguageSwitcher />
          </div>
        </header>
        <div className={`hint-wrap${inOverview ? '' : ' is-hidden'}`}>
          <Hint />
        </div>
      </div>

      <InfoPanel planetId={shownId} open={phase === 'focused'} />
      <LoadingScreen />
    </>
  );
}
