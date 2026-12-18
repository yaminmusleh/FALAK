import { useMemo } from 'react';
import { useI18n } from '../i18n/index.jsx';

export default function Hint() {
  const { t } = useI18n();
  const touch = useMemo(() => window.matchMedia?.('(hover: none)').matches ?? false, []);
  return (
    <p className="hint">
      <span className="hint__dot" aria-hidden="true" />
      {t(touch ? 'ui.instructionTouch' : 'ui.instruction')}
    </p>
  );
}
