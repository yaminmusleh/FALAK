import { useEffect, useState } from 'react';
import { useI18n } from '../i18n/index.jsx';
import { useTextureProgress } from '../textures/textureService.js';

export default function LoadingScreen() {
  const { t } = useI18n();
  const { ready, lowDone, total } = useTextureProgress();
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!ready) return undefined;
    const id = setTimeout(() => setGone(true), 1200);
    return () => clearTimeout(id);
  }, [ready]);

  if (gone) return null;
  return (
    <div className={`loader${ready ? ' is-done' : ''}`} role="status" aria-live="polite">
      <div className="loader__inner">
        <p className="loader__title">{t('ui.loading')}</p>
        <div className="loader__bar">
          <span style={{ transform: `scaleX(${Math.max(0.04, lowDone / total)})` }} />
        </div>
        <p className="loader__detail">{t('ui.loadingDetail')}</p>
      </div>
    </div>
  );
}
