import { useI18n } from '../i18n/index.jsx';

export default function BackButton({ onClick, visible, label }) {
  const { t } = useI18n();
  return (
    <button type="button" className={`back${visible ? ' is-visible' : ''}`} onClick={onClick} tabIndex={visible ? 0 : -1} aria-hidden={!visible}>
      <svg className="back__icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 5l-7 7 7 7" />
      </svg>
      <span>{label ?? t('ui.back')}</span>
    </button>
  );
}
