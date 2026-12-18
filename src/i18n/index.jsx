import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_LANGUAGE, LANGUAGES, LANGUAGE_ORDER } from './languages.js';

const STORAGE_KEY = 'solar-system:lang';
const I18nContext = createContext(null);

const lookup = (obj, path) => path.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), obj);

function readStored() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v && LANGUAGES[v] ? v : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(readStored);
  const locale = LANGUAGES[lang];

  // Direction and language live on <html> so CSS logical properties and :lang() rules react instantly.
  useEffect(() => {
    document.documentElement.lang = locale.meta.code;
    document.documentElement.dir = locale.meta.dir;
    document.title = lookup(locale, 'ui.title') ?? document.title;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* storage unavailable */ }
  }, [lang, locale]);

  const setLang = useCallback((code) => LANGUAGES[code] && setLangState(code), []);

  const t = useCallback(
    (key, vars) => {
      let value = lookup(locale, key) ?? lookup(LANGUAGES[DEFAULT_LANGUAGE], key) ?? key;
      if (typeof value === 'string' && vars) value = value.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
      return value;
    },
    [locale],
  );

  const value = useMemo(
    () => ({
      lang,
      dir: locale.meta.dir,
      setLang,
      t,
      languages: LANGUAGE_ORDER.map((code) => ({ code, short: LANGUAGES[code].meta.short, nativeName: LANGUAGES[code].meta.nativeName })),
    }),
    [lang, locale, setLang, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}
