import { useI18n } from '../i18n/index.jsx';
import { sound, useSoundEnabled } from '../audio/soundEngine.js';

export default function SoundToggle() {
  const { t } = useI18n();
  const on = useSoundEnabled();
  const label = t(on ? 'ui.soundOn' : 'ui.soundOff');
  return (
    <button type="button" className="sound" aria-pressed={on} aria-label={label} title={label} onClick={() => sound.setEnabled(!on)}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
        {on ? (
          <>
            <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
            <path d="M18 6.5a7.6 7.6 0 0 1 0 11" />
          </>
        ) : (
          <path d="M16 9.5l5 5M21 9.5l-5 5" />
        )}
      </svg>
    </button>
  );
}
