import { useEffect, useRef } from 'react';
import { useI18n } from '../i18n/index.jsx';

/** "Do you want to walk on {planet}?" dialog shown after the surface map opens. */
export default function WalkPrompt({ open, name, flight, onYes, onNo }) {
  const { t } = useI18n();
  const yes = useRef();
  useEffect(() => { if (open) yes.current?.focus({ preventScroll: true }); }, [open]);
  return (
    <div className={`walkprompt${open ? ' is-open' : ''}`} role="dialog" aria-modal="false" aria-hidden={!open} aria-labelledby="walk-title" inert={!open}>
      <h3 id="walk-title" className="walkprompt__title">{t(flight ? 'ui.walk.flightTitle' : 'ui.walk.promptTitle', { name })}</h3>
      <p className="walkprompt__body">{t(flight ? 'ui.walk.flightBody' : 'ui.walk.promptBody')}</p>
      <div className="walkprompt__actions">
        <button type="button" ref={yes} className="cta cta--sm" onClick={onYes}>{t('ui.walk.yes')}</button>
        <button type="button" className="ghost" onClick={onNo}>{t('ui.walk.no')}</button>
      </div>
    </div>
  );
}
