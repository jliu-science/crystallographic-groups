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
    <App />
  </StrictMode>
);

;(()=>{
 if(!matchMedia('(orientation: portrait) and (max-width: 740px) and (pointer: coarse)').matches || window.self!==window.top)return;
 const guide=document.createElement('button');
 guide.id='rotate-guide';
 guide.type='button';
 guide.style.cssText='position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;width:100%;height:100%;padding:16px;margin:0;border:none;border-radius:0;background:rgba(6,22,39,.42);color:white;text-align:center;touch-action:none;cursor:pointer;font:600 21px/1.3 system-ui';
 guide.innerHTML='<span style="box-sizing:border-box;width:min(100%,310px);padding:23px 14px;border:1px solid #ffffff44;border-radius:20px;background:rgba(9,32,51,.93);box-shadow:0 16px 54px #00152544"><svg style="display:block;width:68px;height:56px;margin:0 auto 12px" viewBox="0 0 68 56" fill="none" stroke="#64e0ca" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7" y="19" width="54" height="32" rx="6"/><path d="M53 32v6M14 13Q30 -4 49 12m-11 0h11V2"/></svg>Rotate your phone<span style="display:block;color:#d0e2ec;font:400 15px/1.5 system-ui;margin:6px 0 18px">Use landscape for a wider view.</span><span style="display:inline-block;background:#66dfcb;color:#09273a;padding:11px 26px;border-radius:22px;font:600 15px system-ui">Tap to continue</span></span>';
 guide.onclick=()=>guide.remove();
 document.body.append(guide);
})();
