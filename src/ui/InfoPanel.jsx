import { useMemo } from 'react';
import { useI18n } from '../i18n/index.jsx';
import { PLANETS, PLANET_STATS, SURFACE } from '../data/planets.js';

// Unicode isolates keep every number (and its minus sign / decimal point) intact inside Arabic text.
const LRI = '\u2066';
const PDI = '\u2069';

export default function InfoPanel({ planetId, open, canExplore, onExplore }) {
  const { t, lang } = useI18n();
  const planet = PLANETS.find((p) => p.id === planetId);
  const nf = useMemo(() => new Intl.NumberFormat(lang === 'ar' ? 'ar-u-nu-latn' : 'en', { maximumFractionDigits: 2 }), [lang]);
  const num = (v, suffix = '') => `${LRI}${nf.format(v)}${suffix}${PDI}`;

  if (!planet) return <aside className="panel" aria-hidden="true" />;

  const id = planet.id;
  const s = PLANET_STATS[id];
  const span = (m) => `${t(`units.${m.unit}`, { n: num(m.value) })}${m.retro ? ` (${t('units.retro')})` : ''}`;

  const rows = [
    ['distance', `${t('units.millionKm', { n: num(s.distanceMkm) })} (${t('units.au', { n: num(s.au) })})`],
    ['diameter', t('units.km', { n: num(s.diameterKm) })],
    ['day', span(s.rotation)],
    ['year', span(s.orbit)],
    ['temperature', t('units.celsius', { n: num(s.tempC) })],
    ['moons', s.moons === 0 ? t('units.noMoons') : num(s.moons, s.moonsPlus ? '+' : '')],
    ['gravity', t('units.gravity', { n: num(s.gravity), g: num(s.gravity / 9.8) })],
  ];
  const facts = t(`planets.${id}.facts`);
  const learn = t(`planets.${id}.learn`);

  return (
    <aside className={`panel${open ? ' is-open' : ''}`} aria-hidden={!open} inert={!open} aria-labelledby="panel-title">
      <div className="panel__scroll" key={`${id}-${lang}`}>
        <header className="panel__head">
          <p className="panel__class">{t(`classification.${planet.kind}`)}</p>
          <h2 id="panel-title" className="panel__name">{t(`planets.${id}.name`)}</h2>
          <button type="button" className="cta" onClick={onExplore} disabled={!canExplore}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.6 2.4 3.6 5.2 3.6 8.5s-1 6.1-3.6 8.5c-2.6-2.4-3.6-5.2-3.6-8.5s1-6.1 3.6-8.5z" />
            </svg>
            <span>{t(SURFACE[id].kind === 'solid' ? 'ui.surface.explore' : 'ui.surface.exploreClouds')}</span>
          </button>
        </header>

        <section className="panel__section">
          <h3 className="panel__h">{t('ui.panel.about')}</h3>
          <p className="panel__intro">{t(`planets.${id}.intro`)}</p>
          <p className="panel__fact">
            <span className="panel__fact-label">{t('ui.panel.didYouKnow')}</span>
            {t(`planets.${id}.fact`)}
          </p>
        </section>

        <section className="panel__section">
          <h3 className="panel__h">{t('ui.panel.data')}</h3>
          <dl className="stats">
            {rows.map(([key, value]) => (
              <div className="stats__item" key={key}>
                <dt>{t(`ui.stats.${key}`)}</dt>
                <dd>{value}</dd>
              </div>
            ))}
            <div className="stats__item stats__item--wide">
              <dt>{t('ui.stats.atmosphere')}</dt>
              <dd>{t(`planets.${id}.atmosphere`)}</dd>
            </div>
          </dl>
          {s.moonsPlus && <p className="panel__note">{t('ui.panel.moonsNote')}</p>}
        </section>

        <section className="panel__section">
          <h3 className="panel__h">{t('ui.panel.facts')}</h3>
          <ul className="facts">
            {Array.isArray(facts) && facts.map((f) => <li key={f}>{f}</li>)}
          </ul>
        </section>

        <section className="panel__section">
          <h3 className="panel__h">{t('ui.panel.learn')}</h3>
          <div className="learn">
            {Array.isArray(learn) &&
              learn.map((item, i) => (
                <details key={item.q} open={i === 0}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
          </div>
        </section>
      </div>
    </aside>
  );
}
