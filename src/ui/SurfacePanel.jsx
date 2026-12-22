import { useI18n } from '../i18n/index.jsx';
import { PLANETS, SURFACE } from '../data/planets.js';

/** Surface exploration panel: material list (clickable chips) and the card for the selected material. */
export default function SurfacePanel({ planetId, open, selMat, onSelect, realEarth, onWalk }) {
  const { t } = useI18n();
  const planet = PLANETS.find((p) => p.id === planetId);
  if (!planet) return <aside className="panel panel--surface" aria-hidden="true" />;

  const id = planet.id;
  const info = SURFACE[id];
  const clouds = info.kind === 'clouds';
  const name = t(`planets.${id}.name`);
  const mats = t(`planets.${id}.materials`);
  const list = Array.isArray(mats) ? mats : [];
  const current = selMat != null ? list[selMat] : null;

  return (
    <aside className={`panel panel--surface${open ? ' is-open' : ''}`} aria-hidden={!open} inert={!open} aria-labelledby="surface-title">
      <div className="panel__scroll" key={`${id}-${t('ui.title')}`}>
        <header className="panel__head">
          <p className="panel__class">{t(`classification.${planet.kind}`)}</p>
          <h2 id="surface-title" className="panel__name panel__name--sm">{t(clouds ? 'ui.surface.titleClouds' : 'ui.surface.title', { name })}</h2>
        </header>

        {(info.walk || info.flight) && (
          <button type="button" className="cta cta--sm" onClick={onWalk}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="13" cy="4.5" r="1.8" /><path d="M9 21l2-6 3 2v4M11 15l-1-5 4-2 3 4M10 10l-3 2" /></svg>
            <span>{t(info.flight ? 'ui.walk.flightButton' : 'ui.walk.button')}</span>
          </button>
        )}

        {clouds && <p className="panel__lead">{t(`planets.${id}.surfaceNote`)}</p>}
        <p className="panel__intro">{t(clouds ? 'ui.surface.hintClouds' : 'ui.surface.hint')}</p>

        <section className="panel__section">
          <h3 className="panel__h">{t('ui.surface.materials')}</h3>
          <div className="chips" role="group" aria-label={t('ui.surface.materials')}>
            {list.map((m, i) => (
              <button
                type="button"
                key={m.name}
                className="chip"
                aria-pressed={selMat === i}
                onClick={() => onSelect(selMat === i ? null : i)}
              >
                <span className="chip__sw" style={{ background: info.swatches[i] }} aria-hidden="true" />
                {m.name}
              </button>
            ))}
          </div>
        </section>

        <section className="panel__section" aria-live="polite">
          {current ? (
            <article className="matcard" key={`${id}-${selMat}`}>
              <h3 className="matcard__name">
                <span className="chip__sw chip__sw--lg" style={{ background: info.swatches[selMat] }} aria-hidden="true" />
                {current.name}
              </h3>
              <p className="matcard__what">{current.what}</p>
              <dl className="matcard__made">
                <dt>{t('ui.surface.madeOf')}</dt>
                <dd>{current.madeOf}</dd>
              </dl>
              <p className="panel__fact">
                <span className="panel__fact-label">{t('ui.surface.didYouKnow')}</span>
                {current.fact}
              </p>
            </article>
          ) : (
            <p className="panel__note">{t('ui.surface.none')}</p>
          )}
        </section>

        {id === 'earth' && realEarth && <p className="panel__note">{t('ui.surface.continentsNote')}</p>}
      </div>
    </aside>
  );
}
