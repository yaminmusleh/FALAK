// Verifies every language has exactly the same keys and list lengths as English.
import en from '../src/i18n/locales/en.js';
import ar from '../src/i18n/locales/ar.js';
const walk = (o, path = '') => Object.entries(o).flatMap(([k, v]) =>
  Array.isArray(v) ? [`${path}${k}[${v.length}]`] : v && typeof v === 'object' ? walk(v, `${path}${k}.`) : [`${path}${k}`]);
const a = new Set(walk(en)), b = new Set(walk(ar));
const missing = [...a].filter((k) => !b.has(k)), extra = [...b].filter((k) => !a.has(k));
console.log('keys:', a.size, '| missing in ar:', missing, '| extra in ar:', extra);
process.exit(missing.length || extra.length ? 1 : 0);
