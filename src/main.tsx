import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './look.css';
import './mobile.css';
import './fonts.ts';

// one look for the whole site (joe, 2026-12-07)
document.documentElement.classList.add('look');
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
