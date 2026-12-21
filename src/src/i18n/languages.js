// Language registry. To add a language: create locales/<code>.js with the same shape
// as en.js (set meta.dir to 'ltr' or 'rtl'), then register it here.
import en from './locales/en.js';
import ar from './locales/ar.js';

export const DEFAULT_LANGUAGE = 'en';
export const LANGUAGES = { en, ar };
export const LANGUAGE_ORDER = ['en', 'ar'];
