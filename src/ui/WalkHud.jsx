import { useI18n } from '../i18n/index.jsx';
import { useWalkHud, walkState } from '../walk/walkState.js';

const KEYS = [['WASD', 'move'], ['Space / C', 'updown'], ['Shift', 'fast'], ['G', 'ground']];

export default function WalkHud({ visible, planetName, flight }) {
  const { t } = useI18n();
  const hud = useWalkHud();
  const touch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
  const hold = (key, on) => () => { walkState[key] = on; };
  return (
    <div className={`walkhud${visible ? ' is-visible' : ''}`} aria-hidden={!visible}>
      <span className="walkhud__cross" aria-hidden="true" />
      <div className="walkhud__mode">
        <strong>{planetName}</strong>
        <span>{t(flight ? 'ui.walk.modeFlight' : hud.ground ? 'ui.walk.modeGround' : 'ui.walk.modeNoclip')}</span>
      </div>

      {!touch && !hud.locked && <p className="walkhud__lock">{t('ui.walk.clickToLook')}</p>}

      {touch ? (
        <>
          <p className="walkhud__tip">{t('ui.walk.hintTouch')}</p>
          <div className="walkhud__vert">
            <button type="button" aria-label={t('ui.walk.keys.up')} onPointerDown={hold('up', true)} onPointerUp={hold('up', false)} onPointerLeave={hold('up', false)} onPointerCancel={hold('up', false)}>▲</button>
            <button type="button" aria-label={t('ui.walk.keys.down')} onPointerDown={hold('down', true)} onPointerUp={hold('down', false)} onPointerLeave={hold('down', false)} onPointerCancel={hold('down', false)}>▼</button>
          </div>
        </>
      ) : (
        <ul className="walkhud__keys">
          {KEYS.filter(([, label]) => !(flight && label === 'ground')).map(([k, label]) => (
            <li key={k}><kbd>{k}</kbd><span>{t(`ui.walk.keys.${label}`)}</span></li>
          ))}
          <li><kbd>Esc</kbd><span>{t('ui.walk.keys.release')}</span></li>
        </ul>
      )}
    </div>
  );
}
