import { useI18n } from '../i18n/index.jsx';
import { resetMap, zoomAt } from '../scene/mapCtl.js';

export default function MapZoomControls({ visible }) {
  const { t } = useI18n();
  const Btn = ({ label, onClick, children }) => (
    <button type="button" className="zoom__btn" aria-label={label} title={label} onClick={onClick} tabIndex={visible ? 0 : -1}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
    </button>
  );
  return (
    <div className={`zoom${visible ? ' is-visible' : ''}`} role="group" aria-hidden={!visible}>
      <Btn label={t('ui.surface.zoomIn')} onClick={() => zoomAt(1.5)}><path d="M12 5v14M5 12h14" /></Btn>
      <Btn label={t('ui.surface.zoomOut')} onClick={() => zoomAt(1 / 1.5)}><path d="M5 12h14" /></Btn>
      <Btn label={t('ui.surface.reset')} onClick={() => resetMap()}><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5" /></Btn>
    </div>
  );
}
