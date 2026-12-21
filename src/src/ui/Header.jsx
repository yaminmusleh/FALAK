import { useI18n } from '../i18n/index.jsx';

export default function Header() {
  const { t } = useI18n();
  return (
    <div className="brand">
      <span className="brand__rule" aria-hidden="true" />
      <h1 className="brand__title">{t('ui.title')}</h1>
      <p className="brand__subtitle">{t('ui.subtitle')}</p>
    </div>
  );
}
