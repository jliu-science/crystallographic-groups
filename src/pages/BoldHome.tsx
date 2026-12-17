// @ts-nocheck
import { pcRGB, pc } from '../lib/palette.ts';
import { SPACE_GROUPS_230 } from '../crystallography/spaceGroups230.ts';
// Bold home page (approved by jie 2026-12-06): live Ewald sweep on a canvas, scroll story H → L → P → G, then the simulator portals.
// Generated from the standalone preview (scratch mock/bold.html); CSS is scoped under .bh.
import { useEffect, useRef, useState } from 'react';
import { mountSuiteDrawer } from '../lib/suiteDrawer.ts';
import { NoticesModal } from '../components/NoticesModal.tsx';

// Suite trigger placement + phone top bar (≤640px). Desktop sizes are untouched; the menu button only shows on phones.
const NAVCSS = `
html.look .bh nav .bh-logo.bh-logo { margin-right: 0 !important; }
html.look .bh nav .sd-trigger { margin-left: -24px; margin-right: auto; flex-shrink: 0; }
/* push-down top bar (as in pxrd-optics): nav + drawer + phone menu sit in one sticky wrapper; the drawer and menu
   open in the normal flow under the nav and push the page down instead of covering it */
.bh { overflow-x: clip !important; }
html.look .bh .bh-top { position: sticky; top: 0; z-index: 10; }
html.look .bh .bh-top > nav { position: relative !important; top: auto; }
html.look .bh .bh-top .sd-drawer { font-weight: 400; }
html.look .bh .bh-top .sd-drawer:not(.sd-float) { position: static; }
/* the home page's reset (.bh * { margin: 0; padding: 0 }) would flatten the drawer: restore its own spacing */
html.look .bh nav .sd-trigger { padding: 0 8px; }
html.look .bh .bh-top .sd-inner { padding: 18px 32px 24px; margin: 0 auto; }
html.look .bh .bh-top a.sd-card { white-space: normal; }
html.look .bh .bh-top .sd-head { margin-bottom: 14px; }
html.look .bh .bh-top .sd-close { padding: 4px 0; }
html.look .bh .bh-top .sd-text { padding: 10px 12px 12px; }
html.look .bh .bh-top .sd-title { margin-top: 8px; }
html.look .bh .bh-top .sd-sub { margin-top: 3px; }
html.look .bh .bh-menu, html.look .bh .bh-mlist { display: none; }
@media (max-width: 1180px) { html.look .bh nav .sd-trigger { margin-left: -12px; } }
html.look .bh nav .bh-logo { white-space: nowrap; }
/* narrow windows (tablets, phones): the five page links and GitHub collapse into one Menu button */
@media (max-width: 900px) {
  html.look.look.look.look.look .bh nav > a { display: none !important; }
  html.look .bh .bh-menu { display: inline-flex; align-items: center; gap: 4px; flex-shrink: 0; height: 26px; padding: 0 9px; border: 1px solid #b7c6d0; border-radius: 5px; background: transparent; font: 400 13px/1 var(--sans, Inter, system-ui, sans-serif); color: #354b60; cursor: pointer; }
  html.look .bh .bh-menu[aria-expanded="true"] { border-color: #17283b; color: #17283b; background: #f1f0ec; }
  html.look .bh .bh-mlist:not([hidden]) { display: flex; flex-direction: column; position: static; background: #fff; border-bottom: 1px solid rgba(20,21,24,.1); box-shadow: 0 4px 12px rgba(20,21,24,.04); padding: 6px 24px 10px; }
  html.look.look.look.look.look .bh .bh-mlist a { padding: 11px 0; border-bottom: 1px solid #eaf0f3; font: 400 15px/1.2 var(--sans, Inter, system-ui, sans-serif) !important; color: #2b2e34 !important; }
  html.look.look.look.look.look .bh .bh-mlist a:last-child { border-bottom: 0; }
}
@media (max-width: 640px) {
  html.look.look.look.look.look .bh nav { gap: 6px !important; padding: 12px 16px !important; flex-wrap: nowrap; }
  html.look.look.look.look.look .bh nav .bh-logo { font-size: clamp(15px, 4.1vw, 17px) !important; }
  html.look .bh nav .sd-trigger { margin-left: 0; height: 22px; padding: 0 6px; gap: 5px; font-size: 10px; }
  html.look .bh nav .sd-trigger svg { width: 9px; height: 9px; }
  html.look .bh nav .sd-trigger .sd-label { display: inline; }
  html.look .bh .bh-mlist:not([hidden]) { padding: 6px 16px 10px; }
  html.look .bh .bh-top .sd-inner { padding: 16px 18px 20px; }
}
@media (max-width: 375px) { html.look .bh nav .sd-trigger svg { display: none; } }
html.look .bh footer b a { text-decoration: underline; text-decoration-color: rgba(110, 126, 142, 0.42); text-underline-offset: 2px; }
html.look .bh footer b a:hover { text-decoration-color: currentColor; opacity: 0.82; }
`;

const CSS = ".bh{--bg:#171a20;--ink:#f2f2f0;--dim:#a7afba;--line:rgba(255,255,255,.12);--A:#ffb547}\n.bh, .bh *{box-sizing:border-box;margin:0;padding:0}\n.bh a{color:inherit;text-decoration:none}\n.bh{background:radial-gradient(1200px 800px at 72% 38%,#262c36 0%,#1a1e25 55%,#101923 100%) fixed;color:var(--ink);font-family:DengXian,'\u7b49\u7ebf','Microsoft YaHei',ui-sans-serif,system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-font-smoothing:antialiased;overflow-x:hidden}\n.bh nav{position:sticky;top:0;z-index:10;display:flex;align-items:center;gap:38px;padding:18px 48px;font-size:19px;background:rgba(20,23,28,.92);border-bottom:1px solid rgba(255,255,255,.07)}\n.bh nav .bh-logo{font-weight:600;font-size:23px;margin-right:auto}\n.bh nav a{color:#b9c0c9}\n.bh nav a:hover{color:#fff}\n.bh .home{display:grid;grid-template-columns:minmax(500px,600px) 1fr;grid-template-rows:1fr auto;gap:22px 40px;padding:28px 48px 28px;min-height:calc(100vh - 70px)}\n.bh .intro{grid-column:1;grid-row:1;display:flex;flex-direction:column;gap:22px;align-self:center}\n.bh .intro h1{font-weight:600;font-size:clamp(40px,3.9vw,64px);line-height:1.04;letter-spacing:-.02em}\n.bh .intro h1 .hl{color:var(--A)}\n.bh .intro .lede{font-size:17.5px;line-height:1.6;color:#c4cad3;max-width:540px}\n.bh .stage{grid-column:2;grid-row:1;position:relative;min-height:440px}\n.bh .stage canvas{position:absolute;inset:0;width:100%;height:100%}\n.bh .stage .cap{position:absolute;right:0;bottom:4px;font-size:14px;color:var(--dim);text-align:right}\n.bh .stage .cap b{color:var(--c,#fff);font-weight:600}\n.bh .gpanel{--c:#7fb2ff;background:rgba(24,27,34,.86);border:1px solid var(--line);border-radius:14px;padding:22px 26px 0;overflow:hidden;box-shadow:0 24px 50px -32px rgba(0,0,0,.8)}\n.bh .gk{font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#8d96a1;margin-bottom:14px}\n.bh .gtabs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:18px}\n.bh .gt{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:4px;padding:10px 14px 10px;border-radius:10px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.03);transition:background .2s,border-color .2s}\n.bh .gt b{font-weight:400;font-size:34px;line-height:1;color:var(--c)}\n.bh .gt span{font-size:13.5px;color:#9aa3ae}\n.bh .gt:hover{background:rgba(255,255,255,.07)}\n.bh .gt.on{background:rgba(255,255,255,.10);border-color:var(--c)}\n.bh .gt.on span{color:#eef1f5}\n.bh .gp{display:none}\n.bh .gp.on{display:block;animation:gpin .45s ease}\n.bh @keyframes gpin{from{opacity:0;transform:translateY(6px)}\n.bh to{opacity:1;transform:none}\n.bh }\n.gp h2{font-weight:400;font-size:30px;line-height:1.12;letter-spacing:-.01em}\n.bh .gp h2 em{color:var(--c)}\n.bh .gp p{margin-top:10px;color:#c4cad3;line-height:1.6;font-size:16.5px}\n.bh .gp .st{display:flex;gap:28px;margin-top:14px;font-size:13.5px;color:#8e97a3}\n.bh .gp .st b{display:block;color:var(--c);font-weight:400;font-size:24px}\n.bh .gbar{height:3px;margin:18px -26px 0;background:rgba(255,255,255,.06)}\n.bh .gbar span{display:block;height:100%;width:0;background:var(--c)}\n.bh .menu{grid-column:1/-1;grid-row:2;display:grid;grid-template-columns:380px repeat(4,1fr);background:rgba(20,23,28,.9);border:1px solid var(--line);border-radius:14px;overflow:hidden;box-shadow:0 24px 50px -32px rgba(0,0,0,.8)}\n.bh .mini{position:relative;min-height:220px;border-right:1px solid var(--line);background:#121419}\n.bh .mini canvas#mini{position:absolute;inset:0;width:100%;height:100%}\n.bh .mini .mt{position:absolute;left:16px;top:14px;font-size:15px;font-weight:600}\n.bh .mini .mh{position:absolute;left:16px;bottom:12px;font-size:12.5px;color:var(--dim)}\n.bh .mini .mh b{color:#fff;font-weight:500}\n.bh #det{position:absolute;right:12px;top:12px;width:112px;height:112px;border:1px solid rgba(255,255,255,.14);border-radius:6px;background:rgba(8,9,12,.75);overflow:hidden}\n.bh #det canvas{width:100%;height:100%}\n.bh #det span{position:absolute;left:7px;top:5px;font-size:11px;color:#9aa1ab}\n.bh .simx{position:relative;display:flex;flex-direction:column;gap:8px;padding:24px 24px 22px;border-right:1px solid var(--line);transition:background .15s}\n.bh .simx:last-child{border-right:0}\n.bh .simx::before{content:\"\";position:absolute;left:0;right:0;top:0;height:3px;background:var(--c)}\n.bh .simx:hover{background:rgba(255,255,255,.05)}\n.bh .simx .no{font-size:15px;font-weight:600;color:var(--c)}\n.bh .simx b{font-size:25px;font-weight:600;line-height:1.15}\n.bh .simx .ld{font-size:15.5px;line-height:1.5;color:#aeb6c0}\n.bh .simx::after{content:\"\u2192\";position:absolute;right:20px;bottom:16px;font-size:22px;color:var(--c);opacity:0;transform:translateX(-6px);transition:.2s}\n.bh .simx:hover::after{opacity:1;transform:none}\n.bh footer{display:flex;flex-direction:column;align-items:center;gap:8px;padding:30px 48px 36px;border-top:1px solid rgba(255,255,255,.08);color:#8e97a3;font-size:13px;text-align:center}\n.bh footer b{color:#d5d9df;font-size:15px;font-weight:500}\n@media (max-width:1180px){.bh .home{grid-template-columns:1fr}\n.bh .stage{grid-column:1;grid-row:auto;min-height:420px}\n.bh .intro{grid-row:auto}\n.bh .menu{grid-row:auto;grid-template-columns:1fr 1fr}\n.bh .mini{grid-column:1/-1}}\n@media (max-width:640px){.bh .home{padding:20px 16px}\n.bh nav{padding:14px 16px;gap:18px;font-size:15px}\n.bh .menu{grid-template-columns:1fr}\n.bh .gtabs{grid-template-columns:repeat(2,1fr)}}\n.bh .home{padding:22px 48px 22px;gap:18px 40px}\n.bh .intro{gap:16px}\n.bh .intro h1{font-size:clamp(34px,3.3vw,56px)}\n.bh .intro .lede{font-size:16.5px}\n.bh .gpanel{padding:18px 22px 0}\n.bh .gk{margin-bottom:12px}\n.bh .gtabs{margin-bottom:14px}\n.bh .gt{padding:8px 12px}\n.bh .gt b{font-size:28px}\n.bh .gp h2{font-size:26px}\n.bh .gp p{font-size:15.5px;margin-top:8px}\n.bh .gp .st{margin-top:10px}\n.bh .gp .st b{font-size:21px}\n.bh .gbar{margin:14px -22px 0}\n.bh .menu{grid-template-columns:420px repeat(4,1fr)}\n.bh .mini{min-height:190px}\n.bh .simx{padding:20px 22px 18px;gap:6px}\n.bh .simx b{font-size:22px}\n.bh .simx .ld{font-size:14.5px}\n@media (min-height:1000px){.bh .intro h1{font-size:clamp(40px,3.6vw,64px)}\n.bh .gp h2{font-size:30px}\n.bh .simx b{font-size:25px}\n.bh .simx .ld{font-size:15.5px}\n.bh .mini{min-height:220px}}\n.bh .mini .mt,.bh .mini .mh{z-index:2;text-shadow:0 0 6px #121419,0 0 12px #121419}\n.bh .mini::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:linear-gradient(180deg,rgba(18,20,25,.85) 0,rgba(18,20,25,0) 22%,rgba(18,20,25,0) 78%,rgba(18,20,25,.85) 100%)}\n.bh #det{z-index:2}\n.bh .home{grid-template-columns:clamp(480px,40vw,760px) 1fr}\n@media (max-width:1180px){.bh .home{grid-template-columns:1fr}}\n.bh nav{padding:24px 48px!important;font-weight:600}\n.bh nav a{color:#d3d8de!important}\n.bh nav .bh-logo,.bh nav .bh-logo{font-weight:700!important;font-size:25px!important}\n.bh nav .star{display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border:1px solid rgba(255,181,71,.55);border-radius:8px;color:#ffcf85!important;font-size:16px;font-weight:600}\n.bh nav .star:hover{background:rgba(255,181,71,.12);border-color:#ffb547;color:#fff!important}\n.bh .home{min-height:calc(100vh - 86px)!important}\n@media (max-width:1180px){.bh nav .star{display:none}}\n.bh .simx::before{display:none}\n.bh .simx .ic{width:46px;height:46px;border:1px solid rgba(255,255,255,.16);border-radius:10px;display:grid;place-items:center;margin-bottom:6px;background:rgba(255,255,255,.03);transition:border-color .2s,background .2s}\n.bh .simx .ic svg{width:28px;height:28px;fill:none;stroke:#d5d9df;stroke-width:1.5;stroke-linecap:round}\n.bh .simx .ic svg .f{fill:#d5d9df;stroke:none}\n.bh .simx:hover .ic{border-color:rgba(255,255,255,.45);background:rgba(255,255,255,.08)}\n.bh .simx::after{color:#e6e9ed!important}\n.bh .simx:hover b{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:5px}\n.bh .home{min-height:0!important;grid-template-rows:auto auto;padding-top:26px;row-gap:26px}\n.bh .intro{align-self:start}\n.bh .stage{min-height:0}\n.bh .simx b{font-size:26px!important}\n.bh .simx .ld{font-size:16.5px!important;line-height:1.5}\n.bh .simx .ic{width:52px;height:52px}\n.bh .simx .ic svg{width:32px;height:32px}\n.bh .mini .mt{font-size:17px}\n.bh .mini .mh{font-size:14px}\n.bh #det span{font-size:12.5px}\n.bh .home{min-height:calc(100vh - 93px)!important;grid-template-rows:1fr auto!important;padding-top:clamp(22px,3vh,48px);padding-bottom:clamp(22px,3vh,48px);row-gap:clamp(22px,3vh,48px)}\n.bh .intro{align-self:center}\n.bh .stage{min-height:clamp(380px,46vh,900px)}\n.bh .intro h1{font-size:clamp(40px,min(3.9vw,5.4vh),76px)}\n.bh .gp h2{font-size:clamp(28px,2.6vh,38px)}\n.bh .gp p{font-size:clamp(16.5px,1.5vh,20px)}\n.bh .gp .st b{font-size:clamp(24px,2.2vh,32px)}\n.bh .mini{min-height:clamp(190px,19vh,300px)}\n.bh .simx{padding-top:clamp(22px,2.6vh,40px)!important;padding-bottom:clamp(22px,2.6vh,40px)!important}\n.bh .simx b{font-size:clamp(26px,2.3vh,34px)!important}\n.bh .simx .ld{font-size:clamp(16.5px,1.45vh,20px)!important}\n@media (max-width:1180px){.bh .home{min-height:0!important;grid-template-rows:auto!important}}\n@media (max-width:1180px){.bh .home{grid-template-columns:1fr!important}\n.bh .stage{grid-column:1;grid-row:auto;min-height:clamp(360px,50vh,560px)}\n.bh .intro{grid-row:auto}\n.bh .menu{grid-row:auto;grid-template-columns:1fr 1fr}\n.bh .mini{grid-column:1/-1}}\n@media (max-width:640px){.bh .menu{grid-template-columns:1fr}}\n.bh{background-color:#101923}\n.bh nav a{white-space:nowrap}\n@media (max-width:1180px){.bh nav{gap:22px!important;padding:18px 24px!important}\n.bh nav .bh-logo,.bh nav .bh-logo{font-size:21px!important}\n.bh nav a{font-size:16px}}\n.bh .menu{grid-template-columns:clamp(300px,24vw,480px) repeat(4,1fr)}\n.bh .simx b{font-size:clamp(20px,min(1.55vw,2.4vh),34px)!important;line-height:1.15}\n.bh .simx .ld{font-size:clamp(14.5px,min(1.05vw,1.5vh),20px)!important}\n.bh .simx .ic{width:clamp(42px,3.2vw,56px);height:clamp(42px,3.2vw,56px)}\n.bh .gp h2{font-size:clamp(24px,min(2vw,2.8vh),38px)}\n.bh .gp p{font-size:clamp(15px,min(1.1vw,1.6vh),20px)}\n@media (max-width:1180px){.bh .menu{grid-template-columns:1fr 1fr}}\n@media (max-width:640px){.bh .menu{grid-template-columns:1fr}}\n.bh .intro h1{font-size:50px!important}\n.bh .gp h2{font-size:30px!important}\n.bh .gp p{font-size:16.5px!important}\n.bh .gp .st b{font-size:26px!important}\n.bh .simx b{font-size:23px!important;line-height:1.15}\n.bh .simx .ld{font-size:15.5px!important}\n.bh .simx .ic{width:48px!important;height:48px!important}\n.bh .simx .ic svg{width:30px;height:30px}\n.bh .simx{padding-top:28px!important;padding-bottom:28px!important}\n.bh .mini{min-height:230px!important}\n.bh .stage{min-height:400px}\n.bh .home{grid-template-columns:600px 1fr;padding-top:32px;padding-bottom:32px;row-gap:32px}\n.bh .menu{grid-template-columns:400px repeat(4,1fr)}\n@media (max-width:1180px){.bh .home{grid-template-columns:1fr!important}\n.bh .menu{grid-template-columns:1fr 1fr}\n.bh .stage{min-height:420px}}\n@media (max-width:640px){.bh .menu{grid-template-columns:1fr}\n.bh .intro h1{font-size:38px!important}}\n.bh .menu{grid-template-columns:330px repeat(4,1fr)}\n.bh .simx{padding-left:20px!important;padding-right:20px!important}\n.bh .simx b{font-size:21.5px!important}\n@media (min-width:1700px){.bh .simx b{font-size:24px!important}\n.bh .simx{padding-left:26px!important;padding-right:26px!important}}\n@media (min-width:1700px){.bh .menu{grid-template-columns:400px repeat(4,1fr)}}\n@media (max-width:1180px){.bh .menu{grid-template-columns:1fr 1fr}}\n@media (max-width:640px){.bh .menu{grid-template-columns:1fr}}\n.bh main{max-width:none;margin:0;padding:0;display:block}\n.bh{min-height:100vh;position:relative;isolation:isolate;background-color:#101923}\n.bh .bh-ch.bh-hero{padding-top:64px}\n.bh footer .cite{max-width:760px;font-size:12.5px;line-height:1.6;color:#8e97a3}\n.bh footer .cite i{font-style:italic}\n.bh footer .cite a{color:inherit;text-decoration:underline;text-decoration-color:currentColor;text-underline-offset:2px;overflow-wrap:anywhere}\n.bh footer .cite a:hover{opacity:.75}\n.bh footer .cite .nw{white-space:nowrap}\n.bh footer .cite-links{margin-left:10px;white-space:nowrap}\n.bh footer .cite-links span{margin:0 6px;opacity:.6}\n.bh footer .orcid-ic{vertical-align:-2px;margin-right:4px}\n.bh .cite-copy{all:unset;cursor:pointer;margin-left:8px;padding:1px 9px;font-size:11.5px;line-height:1.6;color:inherit;border:1px solid currentColor;border-radius:999px;vertical-align:1px;opacity:.85}\n.bh .cite-copy:hover{opacity:1}\n";
const HTML = `
<div class="bh-top"><nav><span class="bh-logo">Crystallographic Groups</span><a href="#/elements">Elements</a><a href="#/symmetry">Symmetry</a><a href="#/lab">Diffraction lab</a><a href="#/strategy">Strategy</a><a href="#/atlas">Space groups</a><a href="#/idea">Background</a><a class="star" href="https://github.com/jliu-science/crystallographic-groups" target="_blank" rel="noopener"><svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/></svg>GitHub ↗</a><button type="button" class="bh-menu" aria-expanded="false" aria-controls="bh-mlist">Menu <span aria-hidden="true">▾</span></button></nav><div class="bh-mlist" id="bh-mlist" hidden><a href="#/elements">Elements</a><a href="#/symmetry">Symmetry</a><a href="#/lab">Diffraction lab</a><a href="#/strategy">Strategy</a><a href="#/atlas">Space groups</a><a href="#/idea">Background</a><a href="https://github.com/jliu-science/crystallographic-groups" target="_blank" rel="noopener">GitHub ↗</a></div></div>
<main class="home">
  <div class="intro">
    <h1>Lattice, Laue,<br><span class="hl">point and space groups</span></h1>
    <div class="gpanel" id="groups">
      <div class="gk">Four groups, one crystal · P4₁</div>
      <div class="gtabs"><button class="gt on" data-i="1" style="--c:#7fb2ff"><b>H</b><span>Lattice group</span></button><button class="gt" data-i="2" style="--c:#4fdcaa"><b>L</b><span>Laue group</span></button><button class="gt" data-i="3" style="--c:#c99bff"><b>P</b><span>Point group</span></button><button class="gt" data-i="4" style="--c:#ff7a55"><b>G</b><span>Space group</span></button></div>
      <div class="gp on" data-i="1"><p class="gd">Symmetry of the empty lattice. It fixes where the spots sit.</p><div class="st"><span><b>7</b>lattice groups</span><span><b>16</b>operations here</span></div></div>
      <div class="gp" data-i="2"><p class="gd">Point group plus inversion: the symmetry the intensities show, and the group data are usually merged in (keep Friedel mates apart for anomalous work).</p><div class="st"><span><b>11</b>Laue groups</span><span><b>8</b>operations here</span></div></div>
      <div class="gp" data-i="3"><p class="gd">The space group without its translations. In the intensities, seen only through anomalous differences.</p><div class="st"><span><b>32</b>point groups</span><span><b>4</b>operations here</span></div></div>
      <div class="gp" data-i="4"><p class="gd">Every operation, screws and glides included. It shows up mainly as systematic absences.</p><div class="st"><span><b>230</b>space groups</span><span><b>P4₁</b>this crystal</span></div></div>
      <div class="gbar"><span></span></div>
    </div>
  </div>
  <div class="stage" id="stage"><canvas id="scene"></canvas><div class="cap" id="cap"></div></div>
  <div class="menu" id="sims">
    <a class="simx" href="#/elements"><span class="ic"><svg viewBox="0 0 32 32"><path d="M16 4v24"/><rect x="11" y="11" width="10" height="10" rx="1"/></svg></span><b>Elements</b><span class="ld">Inversion, mirrors, rotations, screws and glides.</span><div class="thumb"><canvas id="th-el"></canvas></div></a>
    <a class="simx" href="#/symmetry"><span class="ic"><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="12"/><ellipse cx="16" cy="16" rx="12" ry="4.5"/><path d="M16 4v24"/><circle cx="22" cy="11" r="1.6" class="f"/><circle cx="10" cy="21" r="1.6" class="f"/></svg></span><b>Symmetry</b><span class="ld">Equivalent reflections on layer photos.</span><div class="thumb"><canvas id="th-sym"></canvas></div></a>
    <a class="simx" href="#/lab"><span class="ic"><svg viewBox="0 0 32 32"><circle cx="16" cy="16" r="1.4" class="f"/><circle cx="9" cy="9" r="1.2" class="f"/><circle cx="23" cy="9" r="2.2" class="f"/><circle cx="9" cy="23" r="2.2" class="f"/><circle cx="23" cy="23" r="1.2" class="f"/><circle cx="16" cy="6" r="1.8" class="f"/><circle cx="16" cy="26" r="1.8" class="f"/><circle cx="6" cy="16" r="1.2" class="f"/><circle cx="26" cy="16" r="1.2" class="f"/></svg></span><b>Diffraction lab</b><span class="ld">Build a crystal, read its diffraction layers.</span><div class="thumb"><canvas id="th-lab"></canvas></div></a>
    <a class="simx" href="#/strategy"><span class="ic"><svg viewBox="0 0 32 32"><circle cx="12" cy="16" r="8"/><path d="M2 16h18"/><path d="M12 16l13-8"/><rect x="25" y="3" width="4" height="12" rx="1"/></svg></span><b>Strategy</b><span class="ld">Runs, the Ewald sphere and completeness.</span><div class="mini thumb"><canvas id="mini"></canvas><div id="det"><canvas id="detc" width="300" height="300"></canvas><span>Detector</span></div><span class="mh">ω <i id="om">0°</i> · <i id="nref">0</i> reflections</span></div></a>
    <a class="simx" href="#/atlas"><span class="ic"><svg viewBox="0 0 32 32"><rect x="4" y="4" width="10" height="10" rx="1.5"/><rect x="18" y="4" width="10" height="10" rx="1.5"/><rect x="4" y="18" width="10" height="10" rx="1.5"/><rect x="18" y="18" width="10" height="10" rx="1.5"/></svg></span><b>Space groups</b><span class="ld">All 230 groups. Pick one, every page follows.</span><div class="thumb"><canvas id="th-atlas"></canvas></div></a>
  </div>
</main>
<footer><p class="cite">Cite: <span id="cite-text">jie (2026). <i>Crystallographic Groups: lattice, Laue, point and space groups</i> [Software]. Zenodo. <span class="nw"><a href="https://doi.org/10.5281/zenodo.25011478" target="_blank" rel="noopener">https://doi.org/10.5281/zenodo.25011478</a></span></span><button type="button" class="cite-copy">Copy</button><span class="cite-links"><a class="js-mail" data-u="jliusciencelab" data-d="gmail.com" href="#" title="Questions, feedback or collaboration">Contact</a><span aria-hidden="true">·</span><a href="https://github.com/jliu-science/crystallographic-groups/issues" target="_blank" rel="noopener">Feedback</a><span aria-hidden="true">·</span><a href="https://orcid.org/0000-0002-1301-057X" target="_blank" rel="noopener" title="ORCID 0000-0002-1301-057X"><svg class="orcid-ic" viewBox="0 0 24 24" width="13" height="13" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#A6CE39"/><text x="12" y="16.2" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="11" font-weight="700" fill="#fff">iD</text></svg>ORCID</a></span></p><b>© 2026 J. Liu · Crystallographic Groups · <a href="https://github.com/jliu-science/crystallographic-groups/blob/main/LICENSE" target="_blank" rel="noopener">MIT</a> / <a href="https://github.com/jliu-science/crystallographic-groups/blob/main/CONTENT-LICENSE.md" target="_blank" rel="noopener">CC BY 4.0</a> · <a href="#notices" class="js-notices" role="button" aria-haspopup="dialog">Notices</a></b></footer>
`;

function start(root) {
  const $ = (id) => root.querySelector('#' + id);
  let alive = true, raf = 0;
  root.querySelectorAll('a.js-mail').forEach(function (a) { a.href = 'mailto:' + a.dataset.u + '@' + a.dataset.d; });
  const cite = root.querySelector('.cite-copy');
  if (cite) cite.addEventListener('click', () => {
    const t = (root.querySelector('#cite-text')?.textContent || '').replace(/\s+/g, ' ').trim();
    navigator.clipboard?.writeText(t).then(() => { cite.textContent = 'Copied'; setTimeout(() => { cite.textContent = 'Copy'; }, 1500); }, () => {});
  });

// ---------- crystal: P4_1, a = 5, c = 7 Å ----------
const AS=1/5, CS=1/7, RMAX=0.62, LAM=1.5418, KE=1/LAM;
const atoms=[[0.23,0.11,0.14,1],[0.37,0.29,0.31,.75],[0.06,0.41,0.62,.55]];
const ops=[(x,y,z)=>[x,y,z],(x,y,z)=>[-y,x,z+.25],(x,y,z)=>[-x,-y,z+.5],(x,y,z)=>[y,-x,z+.75]];
function F2(h,k,l){let re=0,im=0;for(const[x,y,z,f]of atoms)for(const o of ops){const[u,v,w]=o(x,y,z);const a=2*Math.PI*(h*u+k*v+l*w);re+=f*Math.cos(a);im+=f*Math.sin(a)}return re*re+im*im}
const pts=[];let imax=0;
for(let h=-4;h<=4;h++)for(let k=-4;k<=4;k++)for(let l=-5;l<=5;l++){
  const g=[h*AS,k*AS,l*CS],r=Math.hypot(...g);if(r>RMAX||(!h&&!k&&!l))continue;
  const absent=(!h&&!k&&l%4!==0);
  const I=absent?0:F2(h,k,l)*Math.exp(-6*r*r);imax=Math.max(imax,I);
  // orbit key under 4 (point group) and 4/m (Laue)
  pts.push({h,k,l,g,r,I,absent,flash:0});
}
pts.forEach(p=>p.s=Math.sqrt(p.I/imax));
const sel={h:2,k:1,l:1};
const orbP=new Set([[2,1,1],[-1,2,1],[-2,-1,1],[1,-2,1]].map(String));
const orbF=new Set([[-2,-1,-1],[1,-2,-1],[2,1,-1],[-1,2,-1]].map(String));

// ---------- canvas ----------
const cv=$('scene'),cx=cv.getContext('2d');
const mv=$('mini'),mx=mv.getContext('2d');
const dc=$('detc'),dx=dc.getContext('2d');
let W,H,MW,MH,DPR;
function rs(){DPR=Math.min(2,devicePixelRatio||1);const r=cv.getBoundingClientRect();W=r.width;H=r.height;cv.width=W*DPR;cv.height=H*DPR;const m=mv.getBoundingClientRect();MW=m.width;MH=m.height;mv.width=MW*DPR;mv.height=MH*DPR}
rs();window.addEventListener('resize',rs);
const ro=new ResizeObserver(()=>rs());ro.observe(cv);ro.observe(mv);
const rec=new Map();
let K=1,Kt=1,gi=1,auto=true,gT=0;
const gtab=[...root.querySelectorAll('.gt')],gpane=[...root.querySelectorAll('.gp')],gbar=root.querySelector('.gbar span'),gpanel=$('groups'),cap=$('cap');
(()=>{const st=$('stage');let dn=null;
  st.addEventListener('pointerdown',e=>{if(!userCtl){userCtl=true;omS=om;}dn={x:e.clientX,y:e.clientY,o:omS,p:pitS};st.setPointerCapture(e.pointerId);st.classList.add('grabbing');hideHint();});
  st.addEventListener('pointermove',e=>{if(!dn)return;omS=dn.o+(e.clientX-dn.x)*0.008;pitS=Math.max(-0.2,Math.min(1.3,dn.p+(e.clientY-dn.y)*0.006));});
  const up=()=>{dn=null;st.classList.remove('grabbing')};st.addEventListener('pointerup',up);st.addEventListener('pointercancel',up);
  const hint=document.createElement('div');hint.className='orbit-hint';hint.textContent='Drag to orbit';let seen=false;try{seen=localStorage.getItem('orbitHint')==='1'}catch(e){}
  if(!seen)st.appendChild(hint);function hideHint(){if(!hint.isConnected)return;try{localStorage.setItem('orbitHint','1')}catch(e){}hint.classList.add('gone');setTimeout(()=>hint.remove(),450)}
})();
const CAPS={1:'<b>H</b> · lattice positions, holohedry 4/mmm',2:'<b>L</b> · Friedel pairs through 000, Laue group 4/m',3:'<b>P</b> · the four equivalents of 211 under point group 4',4:'<b>G</b> · 00l absent unless l = 4n (4₁ screw)'};
function setG(i){gi=i;gT=0;Kt=i;gtab.forEach(b=>b.classList.toggle('on',+b.dataset.i===i));gpane.forEach(p=>p.classList.toggle('on',+p.dataset.i===i));const c=gtab[i-1].style.getPropertyValue('--c');gpanel.style.setProperty('--c',c);cap.style.setProperty('--c',c);cap.innerHTML=CAPS[i];cap.dataset.g=String(i)}
let gLock=0;gtab.forEach(b=>{b.addEventListener('click',()=>{auto=false;gLock=+b.dataset.i;setG(gLock)});b.addEventListener('mouseenter',()=>{if(!gLock)gLock=gi;auto=false;setG(+b.dataset.i)});b.addEventListener('mouseleave',()=>{if(gLock)setG(gLock)})});
function updK(){}
window.addEventListener('scroll',updK);setG(1);
const col={H:pcRGB('#7fb2ff'),L:pcRGB('#4fdcaa'),P:pcRGB('#c99bff'),G:pcRGB('#ff7a55'),A:pcRGB('#ffb547'),W:[240,237,230]};
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const rgba=(c,a)=>`rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`;
function w(k,i){return Math.max(0,1-Math.abs(k-i))}
let om=0,last=0,nrec=0;
const yaw=-0.55,pit=0.38,cyw=Math.cos(yaw),syw=Math.sin(yaw);
// hero scene: drifts on its own until the visitor grabs it, then follows the drag (jie 2026-12-07)
let userCtl=false,omS=0,pitS=0.38;
// one renderer, two views: the big group scene (K = 1..4) and the small Ewald sweep in the menu (K = 0)
function draw(c,Wd,Hd,ox,oy,S,Kv,dt,hits){
  c.setTransform(DPR,0,0,DPR,0,0);c.clearRect(0,0,Wd,Hd);
  const pv=Kv<0.5?pit:pitS,cp=Math.cos(pv),sp=Math.sin(pv);
  const P=(x,y,z)=>{const X=x*cyw-y*syw,Y=x*syw+y*cyw;const y2=Y*sp+z*cp;const depth=Y*cp-z*sp;const f=3.2/(3.2+depth*1.2);return[ox+X*S*f,oy-y2*S*f,f,depth]};
  const gc=Kv<0.5?col.A:Kv<1.5?col.H:Kv<2.5?col.L:Kv<3.5?col.P:col.G;
  const gr=c.createRadialGradient(ox,oy,0,ox,oy,S*0.9);gr.addColorStop(0,rgba(gc,.16));gr.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=gr;c.fillRect(0,0,Wd,Hd);
  const omv=Kv<0.5||!userCtl?om:omS;const co=Math.cos(omv),so=Math.sin(omv);const lab=g=>[g[0]*co-g[1]*so,g[0]*so+g[1]*co,g[2]];
  const w0=w(Kv,0),wH=w(Kv,1),wL=w(Kv,2),wP=w(Kv,3),wG=w(Kv,4);
  const eW=w0+0.12;const c0=[-KE,0,0];
  c.lineWidth=1.1;
  for(const ax of [0,1,2]){c.beginPath();for(let i=0;i<=96;i++){const a=i/96*2*Math.PI;const v=ax==0?[0,Math.cos(a),Math.sin(a)]:ax==1?[Math.cos(a),0,Math.sin(a)]:[Math.cos(a),Math.sin(a),0];const p=P(c0[0]+v[0]*KE,v[1]*KE,v[2]*KE);i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1])}c.strokeStyle=rgba([86,207,225],.55*eW);c.stroke()}
  const b0=P(-2.2*KE,0,0),b1=P(0.9,0,0);const bg=c.createLinearGradient(b0[0],b0[1],b1[0],b1[1]);bg.addColorStop(0,'rgba(255,240,210,0)');bg.addColorStop(.5,rgba(col.A,.9*eW));bg.addColorStop(1,'rgba(255,91,46,0)');c.strokeStyle=bg;c.lineWidth=2;c.beginPath();c.moveTo(b0[0],b0[1]);c.lineTo(b1[0],b1[1]);c.stroke();
  const ap=P(0,0,0),az=P(0,0,0.72);c.strokeStyle=rgba(col.W,.25);c.lineWidth=1;c.beginPath();c.moveTo(ap[0],ap[1]);c.lineTo(az[0],az[1]);c.stroke();
  const L=[];
  for(const p of pts){const g=lab(p.g);const q=P(...g);
    if(hits){const d=Math.hypot(g[0]-c0[0],g[1],g[2])-KE;
      if(Math.abs(d)<0.006&&!p.absent){p.flash=1;const key=p.h+','+p.k+','+p.l;const kx=g[0]-c0[0],ky=g[1],kz=g[2];if(kx>0.05){if(!rec.has(key)){nrec++;rec.set(key,{u:ky/kx,v:kz/kx,s:p.s,life:1})}else rec.get(key).life=1}}
      p.flash*=Math.pow(0.02,dt)}
    L.push([q,p])}
  L.sort((a,b)=>b[0][3]-a[0][3]);
  if(wL>0.02){c.lineWidth=1;for(const[q,p]of L){if(p.s<0.35||p.l<0)continue;const m=P(...lab([-p.g[0],-p.g[1],-p.g[2]]));c.strokeStyle=rgba(col.L,.2*wL*p.s);c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(m[0],m[1]);c.stroke()}}
  const sc=S/400;
  for(const[q,p]of L){
    const key=[p.h,p.k,p.l].join(',');
    let size=(1.2+4.8*p.s)*q[2]*sc;let cc=col.W,a=0.25+0.65*p.s;
    size=size*(1-wH)+2.6*q[2]*sc*wH;cc=mix(cc,col.H,wH);a=a*(1-wH)+0.8*wH;
    cc=mix(cc,col.L,wL*0.6);
    if(wP>0){if(orbP.has(key)){cc=mix(cc,col.P,wP);size+=5*sc*wP;a=1}else if(orbF.has(key)){cc=mix(cc,col.L,wP);size+=3*sc*wP;a=1}else a*=1-0.75*wP}
    if(p.absent&&wG>0.02){c.strokeStyle=rgba(col.G,wG);c.lineWidth=1.6;c.beginPath();c.arc(q[0],q[1],6*q[2]*sc,0,7);c.stroke();a*=1-wG;if(wG>0.5)continue}
    else if(wG>0)a*=1-0.55*wG*(p.h||p.k?1:0);
    if(w0>0.5&&p.flash>0.02){const f=p.flash;const gg=c.createRadialGradient(q[0],q[1],0,q[0],q[1],size*5);gg.addColorStop(0,rgba(col.A,0.9*f));gg.addColorStop(1,'rgba(255,91,46,0)');c.fillStyle=gg;c.beginPath();c.arc(q[0],q[1],size*5,0,7);c.fill();cc=mix(cc,[255,210,140],f)}
    c.fillStyle=rgba(cc,a);c.beginPath();c.arc(q[0],q[1],Math.max(.6,size),0,7);c.fill();
  }
  const o=P(0,0,0);c.fillStyle=rgba(col.A,1);c.beginPath();c.arc(o[0],o[1],3,0,7);c.fill();
}
function frame(t){
  const dt=Math.min(.05,(t-last)/1000||0);last=t;
  if(auto){gT+=dt;if(gT>14)setG(gi%4+1)}
  if(gbar)gbar.style.width=(auto?Math.min(1,gT/14)*100:100)+'%';
  K+=(Kt-K)*Math.min(1,dt*4);
  om+=dt*0.16;
  draw(mx,MW,MH,MW*0.40,MH*0.54,Math.min(MW*0.5,MH*0.72),0,dt,true);
  draw(cx,W,H,W*0.5,H*0.5,Math.min(W,H)*0.78,K,dt,false);
  const D=300;dx.setTransform(1,0,0,1,0,0);dx.clearRect(0,0,D,D);
  for(const[k,r]of rec){r.life=Math.max(0.35,r.life-dt*0.12);const x=D/2+r.u*D*0.62,y=D/2-r.v*D*0.62;if(x<0||x>D||y<0||y>D)continue;const rr=2+8*r.s;const g2=dx.createRadialGradient(x,y,0,x,y,rr*2);g2.addColorStop(0,`rgba(255,220,160,${r.life})`);g2.addColorStop(.5,`rgba(255,91,46,${0.6*r.life})`);g2.addColorStop(1,'rgba(255,91,46,0)');dx.fillStyle=g2;dx.beginPath();dx.arc(x,y,rr*2,0,7);dx.fill()}
  dx.fillStyle='#000';dx.beginPath();dx.arc(D/2,D/2,6,0,7);dx.fill();
  $('om').textContent=((om*180/Math.PI)%360).toFixed(0)+'°';
  $('nref').textContent=nrec;
  if(alive) raf=requestAnimationFrame(frame);
}
raf=requestAnimationFrame(frame);

  return () => { alive = false; cancelAnimationFrame(raf); window.removeEventListener('resize', rs); ro.disconnect(); window.removeEventListener('scroll', updK); };
}

// ---------- small live previews in the simulator entries (jie 2026-12-07) ----------
function startThumbs(root) {
  const AMB = pc('#ffb547'), LAUE = pc('#4fdcaa'), PT = pc('#c99bff'), G = pc('#ff7a55'), INK = pc('#e6e9ed');
  const cvs = ['th-el', 'th-sym', 'th-lab', 'th-atlas'].map((id) => root.querySelector('#' + id));
  let alive = true, raf = 0;
  const fit = (c) => { const r = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(r.width * d) || c.height !== Math.round(r.height * d)) { c.width = Math.round(r.width * d); c.height = Math.round(r.height * d); } const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return [x, r.width, r.height]; };
  // hk0 layer of a 4mm crystal: deterministic intensities
  const I = (h, k) => { const a = Math.abs(h), b = Math.abs(k); const u = Math.max(a, b), v = Math.min(a, b); return 0.25 + 0.75 * Math.abs(Math.sin(u * 1.7 + v * 2.3)) * Math.exp(-(h * h + k * k) / 28); };
  const EQ = [[3, 1, 0], [-1, 3, 0], [-3, -1, 0], [1, -3, 0], [1, 3, 1], [-3, 1, 1], [-1, -3, 1], [3, -1, 1]];
  const ring = (x, cx, cy, r, col, dash, a) => { x.save(); x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = 1.6; x.setLineDash(dash ? [3, 3] : []); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); x.restore(); };
  function elem(t) {
    const [x, W, H] = fit(cvs[0]); x.clearRect(0, 0, W, H);
    const cyc = 5.6, ph = (t / 1000) % cyc;
    const prog = Math.min(1, ph / 4.2);
    const fade = ph > 4.9 ? (cyc - ph) / 0.7 : 1;
    const lx = W * 0.28, ly = H * 0.52, rx = Math.min(W * 0.16, H * 0.26), ry = rx * 0.42;
    x.strokeStyle = PT; x.lineWidth = 1.6; x.globalAlpha = 0.75;
    x.beginPath(); x.moveTo(lx, ly - H * 0.36); x.lineTo(lx, ly + H * 0.36); x.stroke();
    x.strokeStyle = 'rgba(179,153,212,.25)'; x.lineWidth = 1;
    x.beginPath(); x.ellipse(lx, ly, rx, ry, 0, 0, Math.PI * 2); x.stroke();
    const n4 = Math.min(4, Math.floor(prog * 4) + 1);
    x.globalAlpha = fade;
    for (let i = 0; i < n4; i++) {
      const a = -0.3 + i * (Math.PI / 2);
      const px = lx + Math.cos(a) * rx, py = ly + Math.sin(a) * ry;
      x.fillStyle = i === 0 ? INK : PT;
      x.beginPath(); x.arc(px, py, i === 0 ? 3.2 : 2.5, 0, 7); x.fill();
    }
    const sx = W * 0.72, y0 = H * 0.80, y1 = H * 0.22;
    x.save(); x.strokeStyle = G; x.lineWidth = 1.6; x.globalAlpha = 0.8; x.setLineDash([4, 3]);
    x.beginPath(); x.moveTo(sx, y0 + 8); x.lineTo(sx, y1 - 8); x.stroke(); x.restore();
    const steps = 64, maxI = Math.round(prog * steps);
    x.strokeStyle = G; x.lineWidth = 1.3; x.globalAlpha = 0.65 * fade;
    x.beginPath();
    for (let i = 0; i <= maxI; i++) {
      const u = i / steps, a = -0.3 + u * Math.PI * 2;
      const px = sx + Math.cos(a) * rx, py = y0 + (y1 - y0) * u + Math.sin(a) * ry * 0.55;
      i ? x.lineTo(px, py) : x.moveTo(px, py);
    }
    x.stroke();
    x.globalAlpha = fade;
    for (let k = 0; k <= 4; k++) {
      if (prog < k / 4 - 0.01 && k > 0) continue;
      const u = k / 4, a = -0.3 + u * Math.PI * 2;
      const px = sx + Math.cos(a) * rx, py = y0 + (y1 - y0) * u + Math.sin(a) * ry * 0.55;
      x.fillStyle = k === 0 ? INK : k === 4 ? AMB : G;
      x.beginPath(); x.arc(px, py, k === 0 || k === 4 ? 3.2 : 2.5, 0, 7); x.fill();
    }
    x.globalAlpha = 1;
  }
  function sym(t) {
    const [x, W, H] = fit(cvs[1]); x.clearRect(0, 0, W, H);
    const R = Math.min(W, H) * 0.46, cx = W / 2, cy = H / 2, s = R / 5.2;
    x.strokeStyle = 'rgba(255,255,255,.10)'; x.lineWidth = 1; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
    for (let h = -5; h <= 5; h++) for (let k = -5; k <= 5; k++) { if (h * h + k * k > 26) continue; const r = 0.6 + 2.6 * I(h, k); x.fillStyle = 'rgba(236,233,226,' + (0.35 + 0.6 * I(h, k)) + ')'; x.beginPath(); x.arc(cx + h * s, cy - k * s, r, 0, 7); x.fill(); }
    const cyc = 9 * 0.75, ph = (t / 1000) % cyc, n = Math.min(8, Math.floor(ph / 0.75) + 1), fade = ph > 8 * 0.75 ? 1 - (ph - 6) / 0.75 : 1;
    for (let i = 0; i < n; i++) { const [h, k, m] = EQ[i]; ring(x, cx + h * s, cy - k * s, 7, i === 0 ? AMB : m ? PT : LAUE, !!m, fade); }
    if (n > 1 && n <= 8) { const [h0, k0] = EQ[0], [h1, k1] = EQ[n - 1]; const f = Math.min(1, (ph % 0.75) / 0.35); x.save(); x.globalAlpha = 0.7 * fade; x.strokeStyle = EQ[n - 1][2] ? PT : LAUE; x.lineWidth = 1.2; x.beginPath(); x.moveTo(cx + h0 * s, cy - k0 * s); x.lineTo(cx + (h0 + (h1 - h0) * f) * s, cy - (k0 + (k1 - k0) * f) * s); x.stroke(); x.restore(); }
  }
  function lab(t) {
    const [x, W, H] = fit(cvs[2]); x.clearRect(0, 0, W, H);
    const cyc = 6, ph = (t / 1000) % cyc;
    // left: one cell of P4_1, the motif copied by each operation in turn
    const L = Math.min(W * 0.42, H * 0.8), lx = W * 0.25 - L / 2, ly = H / 2 - L / 2;
    x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 1; x.strokeRect(lx, ly, L, L);
    const tri = [[0.23, 0.11], [0.37, 0.29], [0.06, 0.41]];
    const rot = [(a, b) => [a, b], (a, b) => [1 - b, a], (a, b) => [1 - a, 1 - b], (a, b) => [b, 1 - a]];
    const n = Math.min(4, Math.floor(ph / 0.8) + 1);
    for (let i = 0; i < n; i++) { const pts = tri.map(([a, b]) => rot[i](a, b)).map(([a, b]) => [lx + a * L, ly + (1 - b) * L]); const a = Math.min(1, (ph - i * 0.8) / 0.4);
      x.globalAlpha = a; x.fillStyle = LAUE + '33'; x.strokeStyle = LAUE; x.lineWidth = 1.2; x.beginPath(); pts.forEach(([u, v], j) => (j ? x.lineTo(u, v) : x.moveTo(u, v))); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = INK; pts.forEach(([u, v], j) => { x.beginPath(); x.arc(u, v, j ? 1.8 : 2.8, 0, 7); x.fill(); }); x.globalAlpha = 1; }
    // arrow
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(W * 0.47, H / 2); x.lineTo(W * 0.55, H / 2); x.lineTo(W * 0.535, H / 2 - 4); x.moveTo(W * 0.55, H / 2); x.lineTo(W * 0.535, H / 2 + 4); x.stroke();
    // right: the hk0 layer develops once the crystal is built
    const R = Math.min(W * 0.2, H * 0.44), cx = W * 0.77, cy = H / 2, s = R / 4.3, g = Math.max(0, Math.min(1, (ph - 3.2) / 0.8)) * (ph > cyc - 0.5 ? (cyc - ph) / 0.5 : 1);
    x.strokeStyle = 'rgba(255,255,255,.10)'; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke();
    for (let h = -4; h <= 4; h++) for (let k = -4; k <= 4; k++) { if (h * h + k * k > 17 || (!h && !k)) continue; const v = Math.max(0, Math.min(1, (0.5 + 0.5 * Math.sin(4 * Math.atan2(k, h) + 0.7)) * Math.exp(-(h * h + k * k) / 20) * 1.5)); /* 4/m: same under 90° turns and Friedel inversion, not under mirrors */ x.fillStyle = 'rgba(236,233,226,' + (0.15 + 0.8 * v * g) + ')'; x.beginPath(); x.arc(cx + h * s, cy - k * s, 0.6 + 2.4 * v * g, 0, 7); x.fill(); }
  }
  const SYS = ['triclinic', 'monoclinic', 'orthorhombic', 'tetragonal', 'trigonal', 'hexagonal', 'cubic'];
  const sys = SPACE_GROUPS_230.map((g) => Math.max(0, SYS.indexOf(String(g.crystalSystem).toLowerCase())));
  function atlas(t) {
    const [x, W, H] = fit(cvs[3]); x.clearRect(0, 0, W, H);
    const cx = W / 2, cy = H / 2, R0 = Math.min(W, H) * 0.16, R1 = Math.min(W, H) * 0.3, R2 = Math.min(W, H) * 0.47;
    const da = (Math.PI * 2) / 230, sweep = ((t / 1000) * 0.5) % (Math.PI * 2), cur = Math.floor(sweep / da);
    for (let i = 0; i < 230; i++) { const a0 = -Math.PI / 2 + i * da; const sgI = SPACE_GROUPS_230[i]; const len = sgI.isSymmorphic ? 1 : 0.62; /* long bar = symmorphic */ const hit = i === cur;
      x.strokeStyle = hit ? AMB : G; x.globalAlpha = hit ? 1 : 0.55; x.lineWidth = Math.max(1, da * R2 * 0.7);
      x.beginPath(); x.moveTo(cx + Math.cos(a0) * R1, cy + Math.sin(a0) * R1); x.lineTo(cx + Math.cos(a0) * (R1 + (R2 - R1) * len), cy + Math.sin(a0) * (R1 + (R2 - R1) * len)); x.stroke(); }
    x.globalAlpha = 1;
    let i0 = 0; for (let k = 0; k < 7; k++) { let i1 = i0; while (i1 < 230 && sys[i1] === k) i1++; if (i1 === i0) continue; const on = cur >= i0 && cur < i1;
      x.fillStyle = on ? 'rgba(212,165,106,.35)' : k % 2 ? 'rgba(108,184,166,.16)' : 'rgba(255,255,255,.07)'; x.beginPath(); x.arc(cx, cy, R1 - 3, -Math.PI / 2 + i0 * da, -Math.PI / 2 + i1 * da); x.arc(cx, cy, R0, -Math.PI / 2 + i1 * da, -Math.PI / 2 + i0 * da, true); x.closePath(); x.fill(); i0 = i1; }
    x.fillStyle = INK; x.font = '600 ' + Math.round(R0 * 0.55) + 'px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(cur + 1), cx, cy);
  }
  const t0 = performance.now();
  function frame(now) { if (!alive) return; const t = now - t0; try { if (cvs[0]) elem(t); if (cvs[1]) sym(t); if (cvs[2]) lab(t); if (cvs[3]) atlas(t); } catch (e) { console.error(e); } raf = requestAnimationFrame(frame); }
  raf = requestAnimationFrame(frame);
  return () => { alive = false; cancelAnimationFrame(raf); };
}

const HTML_MEMO = { __html: HTML };

function NoticesHost({ rootRef }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const btn = root.querySelector('.js-notices');
    if (!btn) return;
    const onOpen = (e) => {
      e.preventDefault();
      setOpen(true);
    };
    btn.addEventListener('click', onOpen);
    return () => btn.removeEventListener('click', onOpen);
  }, [rootRef]);

  const handleClose = () => {
    setOpen(false);
    const btn = rootRef.current?.querySelector('.js-notices');
    if (btn && btn.focus) requestAnimationFrame(() => btn.focus());
  };

  return <NoticesModal open={open} onClose={handleClose} />;
}

export function BoldHome() {
  const ref = useRef(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    window.scrollTo(0, 0);
    const stop = start(root);
    const stopThumbs = startThumbs(root);
    // in-page anchors (#sims, #groups) scroll instead of changing the router hash
    const onClick = (e) => {
      const a = e.target.closest && e.target.closest('a[href^="#"]:not([href^="#/"])');
      if (!a || a.classList.contains('js-notices')) return;
      e.preventDefault();
      root.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth' });
    };
    root.addEventListener('click', onClick);
    // suite drawer (volume II of IV) right after the site title, and the phone menu
    const top = root.querySelector('.bh-top'), nav = top.querySelector('nav');
    const unmountSuite = mountSuiteDrawer(nav, nav.querySelector('.bh-logo'), top);
    const menu = nav.querySelector('.bh-menu'), mlist = top.querySelector('.bh-mlist');
    const setMenu = (open) => { mlist.hidden = !open; menu.setAttribute('aria-expanded', String(open)); };
    // no stopPropagation: the click also reaches the suite drawer's outside-click handler, so only one panel is open at a time
    const onMenu = () => setMenu(mlist.hidden);
    const onDoc = (e) => { if (!mlist.hidden && !mlist.contains(e.target) && !menu.contains(e.target)) setMenu(false); };
    const onEsc = (e) => { if (e.key === 'Escape' && !mlist.hidden) { setMenu(false); menu.focus(); } };
    menu.addEventListener('click', onMenu);
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => {
      stop(); stopThumbs(); root.removeEventListener('click', onClick);
      unmountSuite(); menu.removeEventListener('click', onMenu); document.removeEventListener('click', onDoc); document.removeEventListener('keydown', onEsc);
    };
  }, []);
  return (
    <>
      <style>{CSS}</style>
      <style>{NAVCSS}</style>
      <div className="bh" ref={ref} dangerouslySetInnerHTML={HTML_MEMO} />
      <NoticesHost rootRef={ref} />
    </>
  );
}
