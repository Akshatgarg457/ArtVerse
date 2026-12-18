import { useEffect, useState } from 'react';
import './StartupAnimation.css';

const WORDMARK = 'ProductVerse'.split('');

function StartupAnimation() {
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!visible) return undefined;

    const exitTimer = window.setTimeout(() => setExiting(true), 1350);
    const hideTimer = window.setTimeout(() => setVisible(false), 2250);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      aria-label="Loading ProductVerse"
      className={`pv-splash${exiting ? ' pv-splash--exiting' : ''}`}
      role="status"
    >
      <div className="pv-splash__inner" aria-hidden="true">
        <svg className="pv-splash__logo" width="76" height="76" viewBox="0 0 64 64">
          <rect width="64" height="64" rx="16" fill="#56c6b8" />
          <path
            d="M20 18h14a10 10 0 0 1 0 20H28v8h-8z M28 25v6h6a3 3 0 0 0 0-6z"
            fill="#fff"
            fillRule="evenodd"
          />
          <circle className="pv-splash__spark" cx="46" cy="46" r="5" fill="#f59e0b" />
        </svg>
        <div className="pv-splash__wordmark">
          {WORDMARK.map((character, index) => (
            <span key={`${character}-${index}`} style={{ '--char-index': index }}>
              {character}
            </span>
          ))}
        </div>
        <span className="pv-splash__tagline">Design. Customize. Share. Shop.</span>
        <div className="pv-splash__bar">
          <span />
        </div>
      </div>
    </div>
  );
}

export default StartupAnimation;
