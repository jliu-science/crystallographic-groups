import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './look.css';
import './mobile.css';
import './fonts.ts';

// one look for the whole site (jie, 2026-12-07)
document.documentElement.classList.add('look');
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App /><RotateHint />
  </StrictMode>
);
import { useEffect, useState } from 'react';

function RotateHint() {
  const [visible, setVisible] = useState(() =>
    matchMedia('(max-width: 600px) and (orientation: portrait) and (pointer: coarse)').matches
  );
  useEffect(() => {
    if (!visible) return;
    const landscape = matchMedia('(orientation: landscape)');
    const dismiss = () => setVisible(false);
    landscape.addEventListener('change', dismiss);
    const timer = window.setTimeout(dismiss, 6500);
    return () => {
      landscape.removeEventListener('change', dismiss);
      window.clearTimeout(timer);
    };
  }, [visible]);
  return visible ? (
    <button className="rotate-hint" onClick={() => setVisible(false)}>
      <svg width="33" height="33" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <rect x="4" y="10" width="24" height="15" rx="3"/><path d="M24 16v3M6 7Q15 -1 24 7m-5 0h5V2"/>
      </svg>
      <span>Rotate your phone for a wider view<small>Tap to stay in portrait</small></span>
    </button>
  ) : null;
}
