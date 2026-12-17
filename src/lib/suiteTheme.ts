/* Crystallography & Diffraction Suite — shared theme color palette switcher for Vol. II (zero dependencies) */

const PALETTE_KEY = 'jliu-suite-palette';
const DEFAULT_ID = 'mineral-jade';

const hexRgb = (h: string): [number, number, number] => {
  const n = parseInt(String(h || '').replace('#', ''), 16);
  return Number.isNaN(n) ? [8, 121, 110] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgbaOf = (h: string, a: number) => { const [r, g, b] = hexRgb(h); return `rgba(${r}, ${g}, ${b}, ${a})`; };
const mixHex = (a: string, b: string, t: number) => {
  const [r1, g1, b1] = hexRgb(a), [r2, g2, b2] = hexRgb(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
  return `#${c(r1, r2)}${c(g1, g2)}${c(b1, b2)}`;
};
const lumOf = (h: string) => {
  const s = hexRgb(h).map(v => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
};
const esc = (s: string) => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));

interface SuitePalette {
  id: string;
  group?: string;
  name: string;
  surface: 'light' | 'dark';
  plotMode: 'light' | 'dark';
  swatches: string[];
  vars: Record<string, string>;
}

const PALETTES: SuitePalette[] = [
  // Default (original Mineral Jade — zero overrides applied)
  {
    id: 'mineral-jade', group: 'default', name: 'Default (Mineral Jade)', surface: 'light', plotMode: 'dark',
    swatches: ['#f5f6f5', '#192f43', '#08796e', '#50d4ba', '#b54832'],
    vars: {
      '--st-paper': '#f5f6f5', '--st-band': '#ffffff', '--st-paper-2': '#eaf0f3',
      '--st-line': '#dce3e7', '--st-line-strong': '#b7c6d0',
      '--st-ink': '#17283b', '--st-ink-2': '#354b60', '--st-muted': '#526477', '--st-faint': '#748697',
      '--st-accent': '#08796e', '--st-accent-soft': 'rgba(8, 121, 110, 0.10)', '--st-sel': '#b54832', '--st-sel-soft': 'rgba(181, 72, 50, 0.09)',
      '--st-on-accent': '#ffffff',
      '--st-vp-bg': 'radial-gradient(ellipse at 50% 45%, #192f43 0%, #0b111a 100%)',
      '--st-vp-solid': '#101923', '--st-vp-line': '#243a4e',
    }
  },

  // Daylight (warm/crisp sunlit editorial chrome + harmonized optical wells for 3D WebGL & X-ray films)
  {
    id: 'paper-editorial', group: 'daylight', name: 'Paper Editorial', surface: 'light', plotMode: 'light',
    swatches: ['#faf9f5', '#eeece5', '#1e4b7a', '#1d64a8', '#c24136'],
    vars: {
      '--st-paper': '#faf9f5', '--st-band': '#ffffff', '--st-paper-2': '#f1eee6',
      '--st-line': '#e2dfd5', '--st-line-strong': '#c6c1b4',
      '--st-ink': '#182230', '--st-ink-2': '#3f4958', '--st-muted': '#616b79', '--st-faint': '#808996',
      '--st-accent': '#1e4b7a', '--st-accent-soft': 'rgba(30, 75, 122, 0.10)', '--st-sel': '#c24136', '--st-sel-soft': 'rgba(194, 65, 54, 0.09)',
      '--st-on-accent': '#ffffff',
      '--st-vp-bg': 'radial-gradient(ellipse at 50% 45%, #203b58 0%, #122338 100%)',
      '--st-vp-solid': '#152840', '--st-vp-line': '#2b4a6c',
    }
  },
  {
    id: 'arctic-slate', group: 'daylight', name: 'Arctic Daylight', surface: 'light', plotMode: 'light',
    swatches: ['#f4f7fb', '#e5eef6', '#1b5fb8', '#0284c7', '#6d28d9'],
    vars: {
      '--st-paper': '#f4f7fb', '--st-band': '#ffffff', '--st-paper-2': '#e8eff7',
      '--st-line': '#dbe5f0', '--st-line-strong': '#bacbdf',
      '--st-ink': '#0f233c', '--st-ink-2': '#354b66', '--st-muted': '#556c86', '--st-faint': '#788ea7',
      '--st-accent': '#1b5fb8', '--st-accent-soft': 'rgba(27, 95, 184, 0.10)', '--st-sel': '#1b5fb8', '--st-sel-soft': 'rgba(27, 95, 184, 0.10)',
      '--st-on-accent': '#ffffff',
      '--st-vp-bg': 'radial-gradient(ellipse at 50% 45%, #1d3f66 0%, #0f243e 100%)',
      '--st-vp-solid': '#132b47', '--st-vp-line': '#295282',
    }
  },
  {
    id: 'botanical-light', group: 'daylight', name: 'Sage Daylight', surface: 'light', plotMode: 'light',
    swatches: ['#f4f7f5', '#e4efe9', '#00786e', '#0d7a6f', '#b45309'],
    vars: {
      '--st-paper': '#f4f7f5', '--st-band': '#ffffff', '--st-paper-2': '#e7f0eb',
      '--st-line': '#d6e5dd', '--st-line-strong': '#b2cbbd',
      '--st-ink': '#132a24', '--st-ink-2': '#355149', '--st-muted': '#516e66', '--st-faint': '#739088',
      '--st-accent': '#00786e', '--st-accent-soft': 'rgba(0, 120, 110, 0.10)', '--st-sel': '#00786e', '--st-sel-soft': 'rgba(0, 120, 110, 0.10)',
      '--st-on-accent': '#ffffff',
      '--st-vp-bg': 'radial-gradient(ellipse at 50% 45%, #183d34 0%, #0d221d 100%)',
      '--st-vp-solid': '#122c26', '--st-vp-line': '#245247',
    }
  },
  {
    id: 'monochrome-lab', group: 'daylight', name: 'Greyscale Print', surface: 'light', plotMode: 'light',
    swatches: ['#f6f6f7', '#e6e7ea', '#1f2328', '#111317', '#6e7781'],
    vars: {
      '--st-paper': '#f6f6f7', '--st-band': '#ffffff', '--st-paper-2': '#ececef',
      '--st-line': '#dfe1e5', '--st-line-strong': '#c2c5cb',
      '--st-ink': '#14161a', '--st-ink-2': '#3f444c', '--st-muted': '#626872', '--st-faint': '#858b95',
      '--st-accent': '#1f2328', '--st-accent-soft': 'rgba(31, 35, 40, 0.09)', '--st-sel': '#1f2328', '--st-sel-soft': 'rgba(31, 35, 40, 0.09)',
      '--st-on-accent': '#ffffff',
      '--st-vp-bg': 'radial-gradient(ellipse at 50% 45%, #282c35 0%, #16181e 100%)',
      '--st-vp-solid': '#1c1f26', '--st-vp-line': '#383e4a',
    }
  },

  // Dark Optics (light workspace × rich mineral optical chambers)
  {
    id: 'nordic-pine', group: 'optics', name: 'Nordic Pine', surface: 'light', plotMode: 'dark',
    swatches: ['#f2f6f3', '#10261f', '#1f6f54', '#74e3b8', '#f0c472'],
    vars: {
      '--st-paper': '#f2f6f3', '--st-band': '#ffffff', '--st-paper-2': '#e4eee8',
      '--st-line': '#d4e2da', '--st-line-strong': '#aec4b7',
      '--st-ink': '#132a21', '--st-ink-2': '#355045', '--st-muted': '#536e63', '--st-faint': '#738f84',
      '--st-accent': '#1f6f54', '--st-accent-soft': 'rgba(31, 111, 84, 0.11)', '--st-sel': '#1f6f54', '--st-sel-soft': 'rgba(31, 111, 84, 0.11)',
      '--st-on-accent': '#ffffff',
      '--st-vp-bg': 'radial-gradient(ellipse at 50% 45%, #16362a 0%, #091712 100%)',
      '--st-vp-solid': '#0d2019', '--st-vp-line': '#254a3c',
    }
  },
  {
    id: 'copper-amber', group: 'optics', name: 'Copper Amber', surface: 'light', plotMode: 'dark',
    swatches: ['#f8f5f0', '#231b16', '#b45309', '#f5b041', '#68d8c8'],
    vars: {
      '--st-paper': '#f8f5f0', '--st-band': '#ffffff', '--st-paper-2': '#efe9df',
      '--st-line': '#e3dacd', '--st-line-strong': '#c8bba7',
      '--st-ink': '#2a1d15', '--st-ink-2': '#524034', '--st-muted': '#746154', '--st-faint': '#948173',
      '--st-accent': '#b45309', '--st-accent-soft': 'rgba(180, 83, 9, 0.11)', '--st-sel': '#b45309', '--st-sel-soft': 'rgba(180, 83, 9, 0.11)',
      '--st-on-accent': '#ffffff',
      '--st-vp-bg': 'radial-gradient(ellipse at 50% 45%, #30221a 0%, #140f0c 100%)',
      '--st-vp-solid': '#1c1510', '--st-vp-line': '#463428',
    }
  },
  {
    id: 'royal-plum', group: 'optics', name: 'Fluorite Plum', surface: 'light', plotMode: 'dark',
    swatches: ['#f7f4f8', '#24182e', '#7c2d6e', '#e38ad0', '#80d8ff'],
    vars: {
      '--st-paper': '#f7f4f8', '--st-band': '#ffffff', '--st-paper-2': '#eee7f1',
      '--st-line': '#e0d6e5', '--st-line-strong': '#c4b4cc',
      '--st-ink': '#271730', '--st-ink-2': '#4f3c5a', '--st-muted': '#6f5b7a', '--st-faint': '#8f7b9a',
      '--st-accent': '#7c2d6e', '--st-accent-soft': 'rgba(124, 45, 110, 0.11)', '--st-sel': '#7c2d6e', '--st-sel-soft': 'rgba(124, 45, 110, 0.11)',
      '--st-on-accent': '#ffffff',
      '--st-vp-bg': 'radial-gradient(ellipse at 50% 45%, #321d40 0%, #140c1c 100%)',
      '--st-vp-solid': '#1d1226', '--st-vp-line': '#492e5c',
    }
  },

  // Full Dark (dark workspace + deep optical chamber)
  {
    id: 'midnight-carbon', group: 'dark', name: 'Midnight Carbon', surface: 'dark', plotMode: 'dark',
    swatches: ['#0d1117', '#161b22', '#58a6ff', '#58a6ff', '#f2b866'],
    vars: {
      '--st-paper': '#0d1117', '--st-band': '#151b23', '--st-paper-2': '#1c2430',
      '--st-line': '#273140', '--st-line-strong': '#3a475c',
      '--st-ink': '#e6edf3', '--st-ink-2': '#b6c2cf', '--st-muted': '#8b97a7', '--st-faint': '#657283',
      '--st-accent': '#58a6ff', '--st-accent-soft': 'rgba(88, 166, 255, 0.16)', '--st-sel': '#58a6ff', '--st-sel-soft': 'rgba(88, 166, 255, 0.16)',
      '--st-on-accent': '#09111d',
      '--st-vp-bg': 'radial-gradient(ellipse at 50% 45%, #162234 0%, #090d13 100%)',
      '--st-vp-solid': '#0d131c', '--st-vp-line': '#273447',
    }
  },
  {
    id: 'obsidian-jade', group: 'dark', name: 'Obsidian Jade', surface: 'dark', plotMode: 'dark',
    swatches: ['#0b1317', '#122026', '#3dd6bf', '#52e0ca', '#c5b3ff'],
    vars: {
      '--st-paper': '#0b1317', '--st-band': '#111d23', '--st-paper-2': '#17272f',
      '--st-line': '#223741', '--st-line-strong': '#314e5b',
      '--st-ink': '#e4f0f2', '--st-ink-2': '#b3c9ce', '--st-muted': '#839ea5', '--st-faint': '#5d7880',
      '--st-accent': '#3dd6bf', '--st-accent-soft': 'rgba(61, 214, 191, 0.16)', '--st-sel': '#3dd6bf', '--st-sel-soft': 'rgba(61, 214, 191, 0.16)',
      '--st-on-accent': '#06201c',
      '--st-vp-bg': 'radial-gradient(ellipse at 50% 45%, #132c36 0%, #071015 100%)',
      '--st-vp-solid': '#0c1a20', '--st-vp-line': '#223d47',
    }
  },
];

const ALL_KEYS = Array.from(new Set(PALETTES.flatMap(p => Object.keys(p.vars))));

const CSS = `
/* Theme Colors dropdown (PowerPoint-style palette switcher) */
.theme-wrap { display: inline-flex; align-items: center; flex-shrink: 0; }
.bh nav .theme-wrap { margin-left: 0; }
.bh nav .sd-trigger + a { margin-left: 0; }
.sb-title .theme-wrap { margin-left: 10px; }
.lx-top > .lx-ex .theme-wrap { margin-left: 10px; align-self: center; }
/* Shift Strategy's fixed top-band copyright left (or hide on narrow desktop) so it NEVER collides with Title or Colors */
@media (min-width: 1281px) {
  html.look:not(#z):not(#m):not(#t) .sim.banded:has(.scan-view) .sim-copy {
    right: 378px !important;
  }
}
@media (min-width: 901px) and (max-width: 1280px) {
  html.look:not(#z):not(#m):not(#t) .sim.banded:has(.scan-view) .sim-copy {
    display: none !important;
  }
}
/* Keep .ax-tools strictly below Row 1 (.lx-back + #colorBtn) on desktop so Colors never overlaps Find input or filter pills */
.atx { position: relative; }
.ax-top { position: relative; }
@media (min-width: 741px) {
  html.look:not(#z):not(#m):not(#t) .ax-top > .lx-back {
    padding-right: 124px !important;
  }
  html.look:not(#z):not(#m):not(#t) .atx:not(.bgx) .ax-top > .ax-tools {
    grid-row: 2 / 4 !important;
  }
  html.look:not(#z):not(#m):not(#t) .atx.bgx .ax-top > .ax-tools {
    grid-column: 1 / -1 !important; grid-row: 3 !important;
  }
  .ax-top > .theme-wrap {
    position: absolute !important; top: 5px !important; right: 28px !important;
    margin: 0 !important; grid-column: 1 / -1 !important; grid-row: 1 !important; z-index: 5;
  }
}
@media (max-width: 740px), (max-width: 960px) and (max-height: 540px) {
  html.look:not(#z):not(#m):not(#t) .ax-top > .lx-back {
    padding-right: 92px !important;
  }
  .atx .ax-top > .theme-wrap,
  .ax-top > .theme-wrap {
    position: absolute !important; right: 12px !important; top: 6px !important;
    margin: 0 !important; z-index: 20;
  }
}

/* Crisp, effortlessly legible diagram & 3D stage labels across ALL palettes */
html.look:not(#z):not(#m):not(#t) .lbl.sx-lbl { font-size: 14px !important; padding: 2px 5px !important; }
html.look:not(#z):not(#m):not(#t) .lbl.sx-ax { font-size: 16px !important; font-weight: 600 !important; }
html.look:not(#z):not(#m):not(#t) .lbl.elx-tick,
html.look:not(#z):not(#m):not(#t) .lbl.elx-copy { font-size: 13px !important; padding: 2px 5px !important; }
html.look:not(#z):not(#m):not(#t) .lbl.lbl-axis { font-size: 15px !important; font-weight: 600 !important; }
html.look:not(#z):not(#m):not(#t) .lbl.lbl-hkl { font-size: 13.5px !important; }
html.look:not(#z):not(#m):not(#t) .orbit-hint { font-size: 12.5px !important; }
html.look:not(#z):not(#m):not(#t) .bh .stage .cap { font-size: 13.5px !important; }
html.look:not(#z):not(#m):not(#t) .bh #det span { font-size: 12px !important; font-weight: 600 !important; }
.color-btn {
  display: inline-flex !important; align-items: center !important; gap: 7px !important;
  height: 28px !important; padding: 0 11px !important;
  background: var(--st-band, #ffffff) !important; color: var(--st-ink-2, #354b60) !important;
  border: 1px solid var(--st-line-strong, #b7c6d0) !important; border-radius: 999px !important;
  font: 500 12px/1 var(--sans, Inter, system-ui, sans-serif) !important; cursor: pointer !important; white-space: nowrap !important;
  transition: border-color .15s, color .15s, background .15s !important;
}
.color-btn:hover, .color-btn[aria-expanded="true"] {
  border-color: var(--st-accent, #08796e) !important; color: var(--st-ink, #17283b) !important; background: var(--st-paper-2, #eaf0f3) !important;
}
.color-quad {
  display: grid !important; grid-template-columns: 1fr 1fr !important; grid-template-rows: 1fr 1fr !important;
  width: 13px !important; height: 13px !important; border-radius: 3px !important; overflow: hidden !important;
  box-shadow: inset 0 0 0 1px rgba(128, 128, 128, 0.28) !important; flex: none !important;
}
.color-quad i { display: block !important; width: 100% !important; height: 100% !important; }
.color-caret { font-size: 10px !important; opacity: .68 !important; line-height: 1 !important; }
.color-menu {
  position: fixed; z-index: 2500;
  width: min(296px, calc(100vw - 20px)); max-height: min(84vh, 690px); overflow-y: auto;
  padding: 8px; background: var(--st-band, #ffffff); color: var(--st-ink, #17283b);
  border: 1px solid var(--st-line-strong, #b7c6d0); border-radius: 12px !important;
  box-shadow: 0 18px 44px rgba(10, 22, 34, 0.24), 0 2px 6px rgba(10, 22, 34, 0.10) !important;
  font-family: var(--sans, Inter, system-ui, sans-serif);
}
.color-menu[hidden] { display: none !important; }
.color-menu * { box-sizing: border-box; }
.pal-group-label {
  padding: 6px 8px 4px; font: 600 10.5px/1.2 var(--sans, Inter, system-ui, sans-serif);
  letter-spacing: .04em; text-transform: uppercase; color: var(--st-faint, #748697);
}
.pal-group-label:first-child { padding-top: 3px; }
.pal-list { display: grid; gap: 1px; }
.pal-item {
  display: grid !important; grid-template-columns: auto 1fr auto !important; align-items: center !important; gap: 10px !important;
  width: 100% !important; padding: 5px 8px !important; border: 1px solid transparent !important; border-radius: 7px !important;
  background: transparent !important; color: var(--st-ink, #17283b) !important; font: 500 12.5px/1.25 var(--sans, Inter, system-ui, sans-serif) !important;
  text-align: left !important; cursor: pointer !important;
}
.pal-item:hover, .pal-item:focus-visible { background: var(--st-paper-2, #eaf0f3) !important; outline: none !important; }
.pal-item.selected { background: var(--st-accent-soft, rgba(8, 121, 110, 0.12)) !important; border-color: var(--st-accent, #08796e) !important; font-weight: 600 !important; }
.pal-swatches {
  display: inline-grid; grid-auto-flow: column; grid-auto-columns: 12px; gap: 2px;
  padding: 2px; border-radius: 4px; background: rgba(128, 128, 128, 0.12);
  border: 1px solid rgba(128, 128, 128, 0.2);
}
.pal-swatches i { display: block; width: 12px; height: 12px; border-radius: 2px; box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.12); }
.pal-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pal-check { font-size: 12px; color: var(--st-accent, #08796e); opacity: 0; }
.pal-item.selected .pal-check { opacity: 1; }
.pal-sep { height: 1px; background: var(--st-line, #dce3e7); margin: 5px 4px; }
.pal-foot { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 2px 2px 0; }
.pal-custom-btn, .pal-reset-btn {
  padding: 6px 8px !important; border: 0 !important; border-radius: 6px !important; background: transparent !important;
  font: 500 12px/1.2 var(--sans, Inter, system-ui, sans-serif) !important; color: var(--st-ink-2, #354b60) !important; cursor: pointer !important;
}
.pal-custom-btn:hover, .pal-reset-btn:hover { background: var(--st-paper-2, #eaf0f3) !important; color: var(--st-ink, #17283b) !important; }
.pal-custom-btn[aria-expanded="true"] { color: var(--st-accent, #08796e) !important; font-weight: 600 !important; }
.custom-panel {
  margin-top: 6px; padding: 10px; border-radius: 8px;
  background: var(--st-paper, #f5f6f5); border: 1px solid var(--st-line, #dce3e7); display: grid; gap: 9px;
}
.custom-panel[hidden] { display: none !important; }
.cp-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; padding: 2px; border-radius: 7px; background: var(--st-paper-2, #eaf0f3); border: 1px solid var(--st-line, #dce3e7); }
.cp-seg button {
  padding: 5px 4px !important; border: 0 !important; border-radius: 5px !important; background: transparent !important;
  font: 500 11px/1.2 var(--sans, Inter, system-ui, sans-serif) !important; color: var(--st-muted, #526477) !important; cursor: pointer !important;
}
.cp-seg button.on { background: var(--st-band, #ffffff) !important; color: var(--st-ink, #17283b) !important; font-weight: 600 !important; }
.cp-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.cp-field { display: flex; flex-direction: column; gap: 4px; font: 500 11px/1.2 var(--sans, Inter, system-ui, sans-serif); color: var(--st-muted, #526477); }
.cp-input { display: flex; align-items: center; gap: 5px; padding: 3px 5px; border: 1px solid var(--st-line-strong, #b7c6d0); border-radius: 6px; background: var(--st-band, #ffffff); }
.cp-input input[type="color"] { width: 20px !important; height: 20px !important; padding: 0 !important; border: 0 !important; background: transparent !important; cursor: pointer !important; flex: none; }
.cp-input span { font-family: var(--mono, ui-monospace, monospace); font-size: 10px; color: var(--st-ink-2, #354b60); overflow: hidden; text-overflow: ellipsis; }
@media (max-width: 900px) {
  .bh nav .theme-wrap { margin-left: auto; margin-right: 4px; }
}
@media (max-width: 640px) {
  .color-btn { height: 25px !important; padding: 0 7px !important; gap: 5px !important; }
  .color-btn .color-label { display: none !important; }
}

/* ==========================================================================
   Non-default theme overrides (Default 'mineral-jade' leaves look.css 100% intact)
   ========================================================================== */
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) {
  --Lb0: var(--st-paper); --Lb1: var(--st-paper-2); --Lb2: var(--st-band); --Lb3: var(--st-paper-2); --Lb4: var(--st-line);
  --Lm1: var(--st-faint); --Lm2: var(--st-muted); --Lt2: var(--st-ink-2); --Lt1: var(--st-ink);
  --t1: var(--st-ink); --t2: var(--st-ink-2); --t3: var(--st-muted); --rule2: var(--st-line);
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) :is(body, .bh, .bh .home, .sim.dark, .sim.dark .sim-canvas:has(.ly-stage), .labx.lv-c, .atx.ax-sun, .bgpage) {
  background: var(--st-paper) !important; color: var(--st-ink) !important;
}
html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) :is(.bh nav, .sim-band, .lx-top, .ax-top, .site-head) {
  background: var(--st-paper) !important; border-bottom-color: var(--st-line-strong) !important; color: var(--st-ink) !important;
}
html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) :is(.sim-band > .sb-title, .lx-top > .lx-tl, .lx-top > .lx-ex, .ax-top > .lx-back) {
  background: var(--st-paper) !important; border-bottom-color: var(--st-line) !important;
}
html.look:not(#z):not(#m):not(#t)[data-surface="light"]:not([data-palette="mineral-jade"]) :is(.sim-band > .sb-title, .lx-top > .lx-tl, .lx-top > .lx-ex, .ax-top > .lx-back) {
  background: var(--st-band) !important;
}
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] .sim-band,
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] .lx-top,
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] .ax-top {
  background: var(--st-band) !important;
}
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] :is(.sim-band > .sb-title, .lx-top > .lx-tl, .lx-top > .lx-ex, .ax-top > .lx-back) {
  background: var(--st-paper) !important;
}
/* Keep high-specificity over #z:#m in mobile.css */
html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) .sim.banded:has(.scan-view) .sim-copy {
  color: var(--st-muted) !important;
}
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] .sim.banded:has(.scan-view) .runcard {
  background: var(--st-paper-2) !important; border-color: var(--st-line-strong) !important; color: var(--st-ink) !important;
}
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] .sim.banded:has(.scan-view) .runcard.on {
  background: var(--st-paper-2) !important; border-color: var(--st-line-strong) !important; border-left: 3px solid var(--st-accent) !important;
}
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] .bh footer,
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] .bh footer > * {
  color: var(--st-muted) !important;
}
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] .bh footer::before {
  background: linear-gradient(90deg, transparent, var(--st-line-strong), transparent) !important;
}
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] .bh footer a {
  color: var(--st-accent) !important;
}
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] .bh footer .cite-copy {
  background: var(--st-paper-2) !important; border-color: var(--st-line-strong) !important; color: var(--st-ink) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) .page-scale button {
  background: var(--st-paper-2) !important; color: var(--st-ink) !important; border-color: var(--st-line-strong) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) .page-scale button:hover:not(:disabled) {
  background: var(--st-band) !important; border-color: var(--st-accent) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) :is(.sim-info, .sim-side, .lx-left, .lx-spine, .lx-read, .ax-insp, .sim-scrub, .right-rail, .bh .menu, .bgpage .card) {
  background: var(--st-band) !important; border-color: var(--st-line) !important; color: var(--st-ink) !important;
  --paper: var(--st-paper); --paper-2: var(--st-paper-2); --sheet: var(--st-band); --surface: var(--st-band); --surface-2: var(--st-paper-2);
  --ink: var(--st-ink); --ink-2: var(--st-ink-2); --muted: var(--st-muted); --faint: var(--st-faint); --line: var(--st-line); --line-strong: var(--st-line-strong);
  --atomA: var(--st-ink); --atomB: var(--st-muted); --atomC: var(--st-line-strong);
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) :is(
  .bh nav .bh-logo, .bh .intro h1, .bh .intro h1 *, .bh .gp h2, .bh .simx b,
  .sb-title b, .lx-tl b, .lx-big, .lx-gs b, .ax-top h1, .ax-big, .ax-insp .sym-s, .ax-go button,
  .elx-big, .elx-cmp-title, .elx-facts dd, .sb-cg-v, .info-title
) {
  color: var(--st-ink) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) .ax-top > .lx-back::after {
  color: var(--st-ink) !important; border-left-color: var(--st-line-strong) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) :is(
  .bh nav a:not(.star), .bh .gp .gd, .bh .simx .ld, .bh .gk,
  .lx-back, .back, .ax-top p, .elx-subname, .elx-def, .elx-facts dt, .lx-read p, .note
) {
  color: var(--st-ink-2) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) .bh nav a.star {
  border-color: var(--st-line-strong) !important; color: var(--st-muted) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) .bh nav a.star:hover {
  border-color: var(--st-ink) !important; color: var(--st-ink) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) .bh .simx .ic {
  border-color: var(--st-line) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) .bh .simx .ic svg {
  stroke: var(--st-ink) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) .bh .simx .ic svg .f {
  fill: var(--st-ink) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) .bh .simx {
  border-right-color: var(--st-line) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) :is(.dseg button.on, .seg button.on, .dbtn.on, .lx-ex button.on, .tabs .on, .ax-filters button.on, .side-tabs button.on, .pbtn.on) {
  background: var(--st-sel-soft) !important; color: var(--st-ink) !important;
  box-shadow: inset 0 -2px 0 var(--st-sel) !important; border-color: var(--st-line-strong) !important;
}
/* Inside dark optical chambers (e.g. #/lab hk0/hk1/h0l/0kl pills), active buttons MUST keep bright light ink */
html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) :is(.lv-c .lx-right, .sim.banded:not(:has(.ly-stage)) .sim-canvas) :is(.dseg button, .seg button) {
  color: #c9cdd4 !important; background: transparent !important;
}
html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) :is(.lv-c .lx-right, .sim.banded:not(:has(.ly-stage)) .sim-canvas) :is(.dseg button.on, .seg button.on) {
  background: rgba(255, 255, 255, 0.14) !important; color: #f5f3ea !important;
  box-shadow: inset 0 -2px 0 #ffd166 !important; border-color: rgba(255, 255, 255, 0.22) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) :is(.lx-left, .lx-spine, .sim-side, .sim-info, .ax-insp, .sim-band) select {
  background-color: var(--st-band) !important; color: var(--st-ink) !important; border-color: var(--st-line-strong) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) .ax-tools input {
  background: var(--st-paper-2) !important; border-color: var(--st-line-strong) !important; color: var(--st-ink) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) :is(.elx-hero-glyph, .elx-note, .elx-restr-card, .bgx-insp .note) {
  background: var(--st-paper) !important; border-color: var(--st-line) !important; color: var(--st-ink-2) !important;
}
/* Keep high-specificity (:not(#z):not(#m):not(#t)) over look.css & mobile.css */
html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) :is(.sb-tools .sb-chip, .ly-toggles .sb-chip, .sb-title .sb-guide) {
  background: var(--st-paper-2) !important; border-color: var(--st-line-strong) !important; color: var(--st-ink-2) !important;
}
html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) :is(.sb-tools .sb-chip.on, .ly-toggles .sb-chip.on, .sb-title .sb-guide:hover, .sb-title .sb-guide.on) {
  background: var(--st-band) !important; color: var(--st-ink) !important; border-color: var(--st-accent) !important;
}
html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) :is(.sb-tools .sb-chip.on, .ly-toggles .sb-chip.on) i {
  background: var(--st-sel) !important; border-color: var(--st-sel) !important;
}
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] .sb-g.on {
  background: rgba(255, 255, 255, 0.07) !important;
  border-color: color-mix(in srgb, var(--c) 55%, transparent) !important;
}
html.look:not(#z):not(#m):not(#t)[data-surface="dark"] .sb-g:hover:not(.on) {
  background: var(--st-paper-2) !important;
}

/* Harmonized optical chambers (3D WebGL, home preview thumbnails & X-ray diffraction stages) */
html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) :is(.sim.banded:not(:has(.ly-stage)) .sim-canvas, .lv-c .lx-right, .ax-field, .bh .stage, .bh .mini, .bh .simx .thumb) {
  background: var(--st-vp-bg) !important; border-color: var(--st-vp-line) !important;
  --Lb0: var(--st-vp-solid); --Lb1: var(--st-vp-solid); --Lb2: var(--st-vp-solid); --Lb3: var(--st-vp-solid); --Lb4: var(--st-vp-line);
  --paper: var(--st-vp-solid); --paper-2: var(--st-vp-line); --sheet: var(--st-vp-solid);
  --surface: var(--st-vp-solid); --surface-2: var(--st-vp-solid);
  --line: var(--st-vp-line); --line-strong: var(--st-vp-line);
}
html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) :is(.sx, .elx-view, .elx-cmp-card + .elx-cmp-card, .elx-cmp-bar, .elx-bar, .sx-cap, .elx-key, .elx-tile, .sx-chip, .sx-tour, .elx-btn) {
  border-color: var(--st-vp-line) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) :is(.sx-help, .sx-pop, .bh #det) {
  background: var(--st-vp-solid) !important; border-color: var(--st-vp-line) !important;
}
html.look.look.look.look.look[data-palette]:not([data-palette="mineral-jade"]) .ly-photo.thumb {
  outline-color: var(--st-line-strong) !important;
}
@media (max-width: 900px) {
  html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) :is(.elx-view, .ax-duo .sx, .sim.banded.two-left .three, .sim.banded.two-left .scan-view, .sim.banded.two-left .scan-view .det-frame, .labx.lv-c .lx-stage .card > .spots-plot, .labx.lv-c .lx-right .card > :is(.controls, .legend, .note)) {
    background: var(--st-vp-solid) !important;
  }
  html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) :is(.ly-left, .layer-view) {
    background: var(--st-paper) !important;
  }
  html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) .labx.lv-c .lx-stage .card > .cell-plot {
    background: var(--st-paper-2) !important;
  }
  html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) .cell-plot::before {
    color: var(--st-ink) !important;
  }
  html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) .labx.lv-c .lx-stage .card > :is(.atom-sliders, .controls) {
    background: var(--st-band) !important; color: var(--st-ink) !important;
  }
  html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) .bh .bh-menu {
    border-color: var(--st-line-strong) !important; color: var(--st-ink-2) !important;
  }
  html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) .bh .bh-mlist:not([hidden]) {
    background: var(--st-band) !important; border-bottom-color: var(--st-line) !important;
  }
  html.look:not(#z):not(#m):not(#t)[data-palette]:not([data-palette="mineral-jade"]) .bh .bh-mlist a {
    color: var(--st-ink) !important; border-bottom-color: var(--st-line) !important;
  }
}

/* Full Dark chrome adjustments */
html.look.look.look.look.look[data-surface="dark"] select {
  color-scheme: dark !important;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23e6edf3' stroke-width='1.2'/%3E%3C/svg%3E") !important;
}
html.look.look.look.look.look[data-surface="dark"] select option {
  background: var(--st-band) !important; color: var(--st-ink) !important;
}
html.look.look.look.look.look[data-surface="dark"] :is(.lx-g.g-lat .lx-k, .ax-chain .g-lat .lx-k) { color: #79b8ff !important; }
html.look.look.look.look.look[data-surface="dark"] :is(.lx-g.g-laue .lx-k, .ax-chain .g-laue .lx-k) { color: #56d4c0 !important; }
html.look.look.look.look.look[data-surface="dark"] :is(.lx-g.g-pt .lx-k, .ax-chain .g-pt .lx-k, .lx-pi) { color: #c4a3ff !important; }
html.look.look.look.look.look[data-surface="dark"] :is(.lx-g.g-sg .lx-k, .ax-chain .g-sg .lx-k) { color: #ff9578 !important; }
html.look.look.look.look.look[data-surface="dark"] [style*="--c:#7fb2ff"],
html.look.look.look.look.look[data-surface="dark"] [style*="--c: #7fb2ff"],
html.look.look.look.look.look[data-surface="dark"] :is(.sim-band, .sim-info, .sim-side, .right-rail) [style*="--c: #79b5ff"] { --c: #79b8ff !important; }
html.look.look.look.look.look[data-surface="dark"] [style*="--c:#4fdcaa"],
html.look.look.look.look.look[data-surface="dark"] [style*="--c: #4fdcaa"],
html.look.look.look.look.look[data-surface="dark"] :is(.sim-band, .sim-info, .sim-side, .right-rail) [style*="--c: #50d4ba"] { --c: #56d4c0 !important; }
html.look.look.look.look.look[data-surface="dark"] [style*="--c:#c99bff"],
html.look.look.look.look.look[data-surface="dark"] [style*="--c: #c99bff"],
html.look.look.look.look.look[data-surface="dark"] :is(.sim-band, .sim-info, .sim-side, .right-rail) [style*="--c: #c19af5"] { --c: #c4a3ff !important; }
html.look.look.look.look.look[data-surface="dark"] [style*="--c:#ff7a55"],
html.look.look.look.look.look[data-surface="dark"] [style*="--c: #ff7a55"] { --c: #ff9578 !important; }
html.look.look.look.look.look[data-surface="dark"] .sb-g.on {
  background: rgba(255, 255, 255, 0.06) !important;
}
html.look.look.look.look.look[data-surface="dark"] .sb-cg.on,
html.look.look.look.look.look[data-surface="dark"] .runcard,
html.look.look.look.look.look[data-surface="dark"] .lv-c .lx-ops li {
  background: var(--st-paper-2) !important; border-color: var(--st-line) !important; color: var(--st-ink) !important;
}
html.look.look.look.look.look[data-surface="dark"] .runcard.on,
html.look.look.look.look.look[data-surface="dark"] .lv-c .lx-ops li.on {
  background: var(--st-paper-2) !important; border-color: var(--st-accent) !important;
}
html.look.look.look.look.look[data-surface="dark"] .sim-scrub .dseg button:not(.on),
html.look.look.look.look.look[data-surface="dark"] .dseg button:not(.on),
html.look.look.look.look.look[data-surface="dark"] .seg button:not(.on) {
  background: transparent !important; color: var(--st-ink-2) !important;
}
html.look.look.look.look.look[data-surface="dark"] :is(.dseg button.on, .seg button.on, .dbtn.on, .lx-ex button.on, .tabs .on, .ax-filters button.on, .side-tabs button.on, .pbtn.on) {
  background: var(--st-paper-2) !important; color: var(--st-ink) !important;
  box-shadow: inset 0 -2px 0 var(--st-accent) !important; border-color: var(--st-accent) !important;
}
html.look.look.look.look.look[data-surface="dark"] .sim-scrub .dbtn:not(.play) {
  background: var(--st-paper-2) !important; color: var(--st-ink) !important; border-color: var(--st-line-strong) !important;
}
html.look.look.look.look.look[data-surface="dark"] .sim-scrub .dbtn.play {
  background: var(--st-accent) !important; color: var(--st-on-accent) !important; border-color: var(--st-accent) !important;
}
html.look.look.look.look.look[data-surface="dark"] :is(.sb-cg:not(.on) .sb-cg-v, .sb-cg-k, .sb-cstats, .lx-gs small) {
  color: var(--st-ink-2) !important;
}
html.look.look.look.look.look[data-surface="dark"] .ss-ewald :is(b, i) { color: #38bdf8 !important; border-color: #38bdf8 !important; }
html.look.look.look.look.look[data-surface="dark"] .ss-res:not(.out) :is(b, i) { color: #c4a3ff !important; border-color: #c4a3ff !important; }
html.look.look.look.look.look[data-surface="dark"] .ss-lim :is(b, i) { color: #94a3b8 !important; border-color: #94a3b8 !important; }
html.look.look.look.look.look[data-surface="dark"] details.more > summary { color: var(--st-ink-2) !important; }
html.look.look.look.look.look[data-surface="dark"] details.more > summary:hover { color: var(--st-ink) !important; }
html.look.look.look.look.look[data-surface="dark"] .lx-read details.more .more-body { background: var(--st-band) !important; border-color: var(--st-line-strong) !important; color: var(--st-ink) !important; }
html.look.look.look.look.look[data-surface="dark"] input[type=range]::-webkit-slider-runnable-track { background: linear-gradient(var(--st-accent), var(--st-accent)) 0 / var(--fill, 0%) 100% no-repeat, var(--st-line-strong) !important; }
html.look.look.look.look.look[data-surface="dark"] input[type=range]::-webkit-slider-thumb { background: var(--st-accent) !important; border-color: var(--st-band) !important; box-shadow: 0 0 0 1px var(--st-accent) !important; }
html.look.look.look.look.look[data-surface="dark"] .bh footer,
html.look.look.look.look.look[data-surface="dark"] .bh footer > * { color: var(--st-muted) !important; }
html.look.look.look.look.look[data-surface="dark"] .bh footer a { color: var(--st-accent) !important; }
html.look.look.look.look.look[data-surface="dark"] .bh footer .cite-copy { background: var(--st-paper-2) !important; border-color: var(--st-line-strong) !important; color: var(--st-ink) !important; }
html.look.look.look.look.look[data-surface="dark"] .ly-photo.thumb > text,
html.look.look.look.look.look[data-surface="dark"] .ly-photo.thumb text:last-of-type { fill: var(--st-ink) !important; }
html.look.look.look.look.look[data-surface="dark"] .ly-photo.thumb { outline-color: var(--st-line-strong) !important; }
html.look.look.look.look.look[data-surface="dark"] .sd-trigger { border-color: var(--st-line-strong) !important; color: var(--st-muted) !important; }
html.look.look.look.look.look[data-surface="dark"] .sd-trigger:hover,
html.look.look.look.look.look[data-surface="dark"] .sd-trigger:focus-visible { border-color: var(--st-ink) !important; color: var(--st-ink) !important; }
html.look.look.look.look.look[data-surface="dark"] .sd-trigger[aria-expanded="true"] { background: var(--st-paper-2) !important; border-color: var(--st-ink) !important; color: var(--st-ink) !important; }
html.look.look.look.look.look[data-surface="dark"] .sd-drawer { background: var(--st-band) !important; border-color: var(--st-line) !important; }
html.look.look.look.look.look[data-surface="dark"] .sd-card { background: var(--st-paper-2) !important; border-color: var(--st-line) !important; }
html.look.look.look.look.look[data-surface="dark"] .sd-title { color: var(--st-ink) !important; }
html.look.look.look.look.look[data-surface="dark"] :is(.sd-sub, .sd-no, .sd-suite, .sd-close) { color: var(--st-muted) !important; }
html.look.look.look.look.look[data-surface="dark"] .sd-card.current { border-color: var(--st-accent) !important; }
`;

interface CustomCfg {
  id: string;
  surface?: string;
  accent?: string;
  trace?: string;
  peak?: string;
}

let activeCfg: CustomCfg = { id: DEFAULT_ID };
let customDraft = { surface: 'optics', accent: '#08796e', trace: '#192f43', peak: '#b54832' };
let customExpanded = false;
let initialized = false;
let wrapEl: HTMLDivElement | null = null;
let menuEl: HTMLDivElement | null = null;

function buildCustomPalette(cfg: CustomCfg): SuitePalette {
  const surfaceMode = cfg.surface || 'optics';
  const baseId = surfaceMode === 'daylight' ? 'botanical-light' : surfaceMode === 'dark' ? 'midnight-carbon' : 'nordic-pine';
  const base = PALETTES.find(p => p.id === baseId) || PALETTES[1];
  const isFullDark = surfaceMode === 'dark';
  const isLightPlot = surfaceMode === 'daylight';
  const accent = cfg.accent || '#08796e';
  const trace = cfg.trace || '#192f43';
  const peak = cfg.peak || '#b54832';
  const onAccent = lumOf(accent) > 0.42 ? '#0e141a' : '#ffffff';
  const wellCenter = lumOf(trace) > 0.28 ? mixHex(trace, '#0b111a', 0.62) : mixHex(trace, '#ffffff', 0.08);
  const wellEdge = mixHex(wellCenter, '#060a0f', 0.58);
  const vars: Record<string, string> = {
    ...base.vars,
    '--st-accent': accent,
    '--st-accent-soft': rgbaOf(accent, isFullDark ? 0.18 : 0.11),
    '--st-sel': peak,
    '--st-sel-soft': rgbaOf(peak, isFullDark ? 0.18 : 0.10),
    '--st-on-accent': onAccent,
    '--st-vp-bg': `radial-gradient(ellipse at 50% 45%, ${wellCenter} 0%, ${wellEdge} 100%)`,
    '--st-vp-solid': wellEdge,
    '--st-vp-line': mixHex(wellCenter, '#ffffff', 0.14),
  };
  return {
    id: 'custom',
    name: 'Custom',
    surface: isFullDark ? 'dark' : 'light',
    plotMode: isLightPlot ? 'light' : 'dark',
    swatches: [vars['--st-paper'], wellCenter, accent, trace, peak],
    vars,
  };
}

function resolvePalette(cfg: CustomCfg | null): SuitePalette {
  if (cfg && cfg.id === 'custom') return buildCustomPalette(cfg);
  return PALETTES.find(p => p.id === (cfg && cfg.id)) || PALETTES[0];
}

function updateQuad(swatches: string[]) {
  if (!wrapEl) return;
  const q = [swatches[0], swatches[1], swatches[2], swatches[3]];
  wrapEl.querySelectorAll<HTMLElement>('.color-quad i').forEach((el, i) => {
    el.style.backgroundColor = q[i] || swatches[0];
  });
}

function positionMenu() {
  const btn = document.getElementById('colorBtn');
  if (!btn || !menuEl || menuEl.hidden) return;
  const r = btn.getBoundingClientRect();
  const mw = menuEl.offsetWidth || 288;
  const left = Math.max(10, Math.min(window.innerWidth - mw - 10, r.right - mw));
  menuEl.style.left = `${left}px`;
  const spaceBelow = window.innerHeight - r.bottom - 16;
  const spaceAbove = r.top - 16;
  if (spaceBelow < 280 && spaceAbove > spaceBelow) {
    menuEl.style.top = 'auto';
    menuEl.style.bottom = `${window.innerHeight - r.top + 6}px`;
    menuEl.style.maxHeight = `${Math.max(200, Math.min(680, spaceAbove))}px`;
  } else {
    menuEl.style.bottom = 'auto';
    menuEl.style.top = `${r.bottom + 6}px`;
    menuEl.style.maxHeight = `${Math.max(220, Math.min(680, spaceBelow))}px`;
  }
}

function renderMenuState() {
  if (!menuEl) return;
  menuEl.querySelectorAll<HTMLButtonElement>('.pal-item').forEach(btn => {
    const on = btn.dataset.palId === activeCfg.id;
    btn.classList.toggle('selected', on);
    btn.setAttribute('aria-checked', on ? 'true' : 'false');
  });
  const panel = document.getElementById('customPanel');
  if (panel) panel.hidden = !customExpanded;
  const customBtn = document.getElementById('palCustomBtn');
  if (customBtn) customBtn.setAttribute('aria-expanded', customExpanded ? 'true' : 'false');
  menuEl.querySelectorAll<HTMLButtonElement>('.cp-seg button').forEach(b => b.classList.toggle('on', b.dataset.surfaceMode === customDraft.surface));
  const aEl = document.getElementById('cpAccent') as HTMLInputElement | null;
  const tEl = document.getElementById('cpTrace') as HTMLInputElement | null;
  const pEl = document.getElementById('cpPeak') as HTMLInputElement | null;
  if (aEl) { aEl.value = customDraft.accent; const h = document.getElementById('cpAccentHex'); if (h) h.textContent = customDraft.accent; }
  if (tEl) { tEl.value = customDraft.trace; const h = document.getElementById('cpTraceHex'); if (h) h.textContent = customDraft.trace; }
  if (pEl) { pEl.value = customDraft.peak; const h = document.getElementById('cpPeakHex'); if (h) h.textContent = customDraft.peak; }
}

function applyPalette(cfg: CustomCfg | null, { persist = false, preview = false } = {}) {
  const pal = resolvePalette(cfg);
  const root = document.documentElement;
  ALL_KEYS.forEach(k => root.style.removeProperty(k));
  if (pal.id !== DEFAULT_ID) {
    Object.entries(pal.vars).forEach(([k, v]) => root.style.setProperty(k, v));
  }
  root.dataset.palette = pal.id;
  root.dataset.surface = pal.surface;
  root.dataset.plotMode = pal.plotMode;
  updateQuad(pal.swatches);
  if (!preview) {
    activeCfg = cfg && cfg.id === 'custom' ? { ...cfg } : { id: pal.id };
    if (persist) {
      try { localStorage.setItem(PALETTE_KEY, JSON.stringify(activeCfg)); } catch {}
    }
    renderMenuState();
    if (customExpanded) document.getElementById('customPanel')?.scrollIntoView({ block: 'nearest' });
  }
}

function ensureInitialized() {
  if (initialized) return;
  initialized = true;

  const style = document.createElement('style');
  style.id = 'suite-theme-css';
  style.textContent = CSS;
  document.head.appendChild(style);

  wrapEl = document.createElement('div');
  wrapEl.className = 'theme-wrap';
  wrapEl.id = 'themeWrap';
  wrapEl.innerHTML = `
    <button type="button" id="colorBtn" class="color-btn" aria-haspopup="menu" aria-expanded="false" aria-controls="colorMenu" title="Theme colours">
      <span class="color-quad" aria-hidden="true"><i data-q="0"></i><i data-q="1"></i><i data-q="2"></i><i data-q="3"></i></span>
      <span class="color-label">Colours</span>
      <span class="color-caret" aria-hidden="true">▾</span>
    </button>`;

  menuEl = document.createElement('div');
  menuEl.id = 'colorMenu';
  menuEl.className = 'color-menu';
  menuEl.setAttribute('role', 'menu');
  menuEl.setAttribute('aria-label', 'Theme Colours');
  menuEl.hidden = true;
  document.body.appendChild(menuEl);

  const groups: [string, string][] = [
    ['default', 'Default'],
    ['daylight', 'Daylight'],
    ['optics', 'Dark Optics'],
    ['dark', 'Full Dark'],
  ];
  menuEl.innerHTML = groups.map(([key, label]) => {
    const items = PALETTES.filter(p => p.group === key).map(p => `
      <button type="button" class="pal-item" role="menuitemradio" aria-checked="false" data-pal-id="${p.id}">
        <span class="pal-swatches" aria-hidden="true">${p.swatches.map(c => `<i style="background:${c}"></i>`).join('')}</span>
        <span class="pal-name">${esc(p.name)}</span>
        <span class="pal-check" aria-hidden="true">✓</span>
      </button>`).join('');
    return `<div class="pal-group-label">${label}</div><div class="pal-list">${items}</div>`;
  }).join('<div class="pal-sep"></div>') + `
    <div class="pal-sep"></div>
    <div class="pal-foot">
      <button type="button" class="pal-custom-btn" id="palCustomBtn" aria-expanded="false">Customise Colours…</button>
      <button type="button" class="pal-reset-btn" id="palResetBtn">Reset</button>
    </div>
    <div class="custom-panel" id="customPanel" hidden>
      <div class="cp-seg" role="group" aria-label="Surface mode">
        <button type="button" data-surface-mode="daylight">Daylight</button>
        <button type="button" data-surface-mode="optics">Dark Optics</button>
        <button type="button" data-surface-mode="dark">Full Dark</button>
      </div>
      <div class="cp-grid">
        <label class="cp-field">Accent<span class="cp-input"><input type="color" id="cpAccent" /><span id="cpAccentHex"></span></span></label>
        <label class="cp-field">Stage<span class="cp-input"><input type="color" id="cpTrace" /><span id="cpTraceHex"></span></span></label>
        <label class="cp-field">Active<span class="cp-input"><input type="color" id="cpPeak" /><span id="cpPeakHex"></span></span></label>
      </div>
    </div>`;

  const closeMenu = (restore = true) => {
    if (!menuEl || menuEl.hidden) return;
    menuEl.hidden = true;
    wrapEl?.querySelector('#colorBtn')?.setAttribute('aria-expanded', 'false');
    if (restore) applyPalette(activeCfg, { preview: true });
  };
  const openMenu = () => {
    if (!menuEl) return;
    renderMenuState();
    menuEl.hidden = false;
    wrapEl?.querySelector('#colorBtn')?.setAttribute('aria-expanded', 'true');
    positionMenu();
  };

  menuEl.querySelectorAll<HTMLButtonElement>('.pal-item').forEach(btn => {
    btn.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') applyPalette({ id: btn.dataset.palId || DEFAULT_ID }, { preview: true });
    });
    btn.addEventListener('click', () => {
      applyPalette({ id: btn.dataset.palId || DEFAULT_ID }, { persist: true });
      closeMenu(false);
    });
  });
  menuEl.querySelectorAll<HTMLElement>('.pal-list').forEach(list => {
    list.addEventListener('pointerleave', e => {
      if (e.pointerType === 'mouse') applyPalette(activeCfg, { preview: true });
    });
  });

  document.getElementById('palCustomBtn')?.addEventListener('click', () => {
    customExpanded = !customExpanded;
    if (customExpanded && activeCfg.id !== 'custom') {
      const cur = resolvePalette(activeCfg);
      customDraft = {
        surface: cur.surface === 'dark' ? 'dark' : cur.plotMode === 'light' ? 'daylight' : 'optics',
        accent: cur.vars['--st-accent'] || '#08796e',
        trace: cur.vars['--st-vp-solid'] || '#192f43',
        peak: cur.vars['--st-sel'] || '#b54832',
      };
    }
    renderMenuState();
    positionMenu();
    if (customExpanded) document.getElementById('customPanel')?.scrollIntoView({ block: 'nearest' });
  });

  document.getElementById('palResetBtn')?.addEventListener('click', () => {
    customExpanded = false;
    customDraft = { surface: 'optics', accent: '#08796e', trace: '#192f43', peak: '#b54832' };
    applyPalette({ id: DEFAULT_ID }, { persist: true });
    closeMenu(false);
  });

  menuEl.querySelectorAll<HTMLButtonElement>('.cp-seg button').forEach(btn => {
    btn.addEventListener('click', () => {
      customDraft.surface = btn.dataset.surfaceMode || 'optics';
      applyPalette({ id: 'custom', ...customDraft }, { persist: true });
    });
  });

  ([['cpAccent', 'accent'], ['cpTrace', 'trace'], ['cpPeak', 'peak']] as const).forEach(([id, field]) => {
    document.getElementById(id)?.addEventListener('input', e => {
      customDraft[field] = (e.target as HTMLInputElement).value;
      applyPalette({ id: 'custom', ...customDraft }, { persist: true });
    });
  });

  wrapEl.querySelector('#colorBtn')?.addEventListener('click', e => {
    e.stopPropagation();
    if (!menuEl || menuEl.hidden) openMenu(); else closeMenu();
  });
  document.addEventListener('click', e => {
    const t = e.target as Node;
    if (wrapEl && menuEl && !wrapEl.contains(t) && !menuEl.contains(t)) closeMenu();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  window.addEventListener('resize', positionMenu);
  window.addEventListener('scroll', positionMenu, true);

  let saved: CustomCfg | null = null;
  try { const raw = localStorage.getItem(PALETTE_KEY); if (raw) saved = JSON.parse(raw); } catch {}
  if (saved && saved.id === 'custom') {
    customDraft = {
      surface: saved.surface || 'optics',
      accent: saved.accent || '#08796e',
      trace: saved.trace || '#192f43',
      peak: saved.peak || '#b54832',
    };
  }
  applyPalette(saved || { id: DEFAULT_ID }, { persist: false });
}

export function mountSuiteTheme() {
  ensureInitialized();
  if (!wrapEl) return;
  if (menuEl && !menuEl.hidden) {
    menuEl.hidden = true;
    wrapEl.querySelector('#colorBtn')?.setAttribute('aria-expanded', 'false');
  }

  // 1. Home page navbar (.bh nav)
  const bhNav = document.querySelector('.bh nav');
  if (bhNav) {
    const star = bhNav.querySelector('a.star') || bhNav.querySelector('.bh-menu');
    if (star) bhNav.insertBefore(wrapEl, star);
    else bhNav.appendChild(wrapEl);
    updateQuad(resolvePalette(activeCfg).swatches);
    return;
  }

  // 2. Banded simulators (#/strategy, #/symmetry) -> .sim-band > .sb-title
  const sbTitle = document.querySelector('.sim-band > .sb-title');
  if (sbTitle) {
    sbTitle.appendChild(wrapEl);
    updateQuad(resolvePalette(activeCfg).swatches);
    return;
  }

  // 3. Diffraction Lab (#/lab) -> .lx-top > .lx-ex
  const lxEx = document.querySelector('.lx-top > .lx-ex');
  if (lxEx) {
    lxEx.appendChild(wrapEl);
    updateQuad(resolvePalette(activeCfg).swatches);
    return;
  }

  // 4. Atlas / Elements / Background (#/atlas, #/elements, #/idea) -> sibling inside .ax-top
  const axTop = document.querySelector('.ax-top');
  if (axTop) {
    axTop.appendChild(wrapEl);
    updateQuad(resolvePalette(activeCfg).swatches);
    return;
  }
}
