import { useEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { PLANETS } from './data/planets.js';
import { useI18n } from './i18n/index.jsx';
import { detectQuality, hasWebGL } from './quality.js';
import { FOV } from './scene/constants.js';
import SpaceScene from './scene/SpaceScene.jsx';
import { startTextureGeneration, useTextureProgress } from './textures/textureService.js';
import Header from './ui/Header.jsx';
import Hint from './ui/Hint.jsx';
import LanguageSwitcher from './ui/LanguageSwitcher.jsx';
import LoadingScreen from './ui/LoadingScreen.jsx';

export default function App() {
  const { t } = useI18n();
  const quality = useMemo(detectQuality, []);
  const webgl = useMemo(hasWebGL, []);
  const [maxDpr, setMaxDpr] = useState(quality.maxDpr);
  const { ready } = useTextureProgress();

  useEffect(() => {
    if (webgl) startTextureGeneration(quality);
  }, [webgl, quality]);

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
          <SpaceScene labels={labels} quality={quality} />
        </Canvas>
      </div>

      <div className={`ui${ready ? ' is-ready' : ''}`}>
        <header className="ui__top">
          <Header />
          <LanguageSwitcher />
        </header>
        <Hint />
      </div>

      <LoadingScreen />
    </>
  );
}
