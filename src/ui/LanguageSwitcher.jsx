import { useI18n } from '../i18n/index.jsx';

export default function LanguageSwitcher() {
  const { lang, setLang, languages, t } = useI18n();
  return (
    <div className="lang" role="group" aria-label={t('ui.language')}>
      {languages.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={l.code === lang}
          title={l.nativeName}
          onClick={() => setLang(l.code)}
        >
          {l.code === 'ar' ? l.nativeName : l.short}
        </button>
      ))}
    </div>
  );
}
