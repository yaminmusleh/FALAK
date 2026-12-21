import { useMemo } from 'react';
import { useI18n } from '../i18n/index.jsx';

export default function Hint({ mode = 'overview' }) {
  const { t } = useI18n();
  const touch = useMemo(() => window.matchMedia?.('(hover: none)').matches ?? false, []);
  const key = mode === 'map' ? 'ui.surface.mapHint' : touch ? 'ui.instructionTouch' : 'ui.instruction';
  return (
    <p className="hint">
      <span className="hint__dot" aria-hidden="true" />
      {t(key)}
    </p>
  );
}
