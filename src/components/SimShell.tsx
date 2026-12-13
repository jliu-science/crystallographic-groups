import React, { useState } from 'react';
import { ascii, ob, Ob, obs } from '../lib/ob.tsx';
import { SPACE_GROUPS_230, SPACE_GROUP_BY_NUMBER } from '../crystallography/spaceGroups230.ts';
import type { SpaceGroupEntry } from '../crystallography/types.ts';

/** one line shown at the foot of every page */
export const COPYRIGHT = '© 2026 J. Liu · Crystallographic Groups · MIT / CC BY 4.0';

export function SimShell({ title, subtitle, guide, canvas, overlay, children, theme, info, controlsLeft, band, bandTools, pageScale, noSide }: {
  /** extra controls placed on the band's title row */
  pageScale?: number;
  bandTools?: React.ReactNode;
  /** bold stage layout: a dark top band spanning the page (title, space group, groups) */
  band?: React.ReactNode;
  /** with an info panel: drop the controls column (they live in the band) */
  noSide?: boolean;
  theme?: 'light' | 'dark'; title: string; subtitle: string; guide: React.ReactNode; canvas: React.ReactNode; overlay?: React.ReactNode; children: React.ReactNode;
  /** optional right-hand panel; when given, the controls move to the left */
  info?: React.ReactNode;
  /** two columns with the controls on the left (no info panel) */
  controlsLeft?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const side = (
    <aside className={`sim-side ${info || controlsLeft ? 'left' : ''}`}>
      <a className="back" href="#/">← Home</a>
      <h1>{title}</h1>
      <p className="sub">{subtitle}</p>
      <div className={`guide ${open ? 'open' : ''}`}>
        <button onClick={() => setOpen(!open)}>
          <span>Guide</span><span>{open ? '▾' : '▸'}</span>
        </button>
        {open && <div className="guide-body">{guide}</div>}
      </div>
      {children}
    </aside>
  );
  if (band) {
    return (
      <div style={pageScale ? { zoom: pageScale } : undefined} className={`sim dark banded ${info ? (noSide ? 'b-info' : 'three-col') : 'two-left'}`}>
        <header className="sim-band">
          <div className="sb-title"><a className="lx-back" href="#/">← Home</a><b title={subtitle}>{title}</b>
            {bandTools && <div className="sb-tools">{bandTools}</div>}
            <button className={`sb-guide ${open ? 'on' : ''}`} onClick={() => setOpen(!open)}>{open ? 'Close guide' : 'Guide'}</button></div>
          {band}
        </header>
        {open && <div className="sb-guide-pop">{guide}</div>}
        {!noSide && (
          <aside className="sim-side left">{children}</aside>
        )}
        <div className="sim-canvas">
          {canvas}
          {overlay}
          <div className="sim-copy">{COPYRIGHT}</div>
        </div>
        {info && <aside className="sim-info">{info}</aside>}
      </div>
    );
  }
  return (
    <div className={`sim ${theme === 'light' ? 'light' : theme === 'dark' ? 'dark' : ''} ${info ? 'three-col' : controlsLeft ? 'two-left' : ''}`}>
      {(info || controlsLeft) && side}
      <div className="sim-canvas">
        {canvas}
        {overlay}
        <div className="sim-copy">{COPYRIGHT}</div>
      </div>
      {info ? <aside className="sim-info">{info}</aside> : controlsLeft ? null : side}
    </div>
  );
}

/** big space-group symbol with previous / next and a full list, for the dark top band */
export function SgBig({ sg, onChange }: { sg: SpaceGroupEntry; onChange: (s: SpaceGroupEntry) => void }) {
  const step = (d: number) => onChange(SPACE_GROUP_BY_NUMBER.get(((sg.number - 1 + d + 230) % 230) + 1)!);
  return (
    <div className="lx-sg sb-sg">
      <button className="lx-step" onClick={() => step(-1)} aria-label="Previous space group">‹</button>
      <div className="lx-sym">
        <span className="lx-big">{obs(sg.hmPretty)}</span>
        <label className="lx-no">No.
          <select value={sg.number} onChange={(e) => onChange(SPACE_GROUP_BY_NUMBER.get(Number(e.target.value))!)}>
            {SPACE_GROUPS_230.map((s) => <option key={s.number} value={s.number}>{s.number}. {ascii(s.hmPretty)}</option>)}
          </select>
        </label>
      </div>
      <button className="lx-step" onClick={() => step(1)} aria-label="Next space group">›</button>
    </div>
  );
}

export function Field({ label, value, children }: { label: string; value?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="field">
      <div className="field-head"><span>{label}</span>{value !== undefined && <b>{value}</b>}</div>
      {children}
    </div>
  );
}

export function Seg<T extends string>({ options, value, onChange }: {
  options: [T, React.ReactNode][]; value: T; onChange: (v: T) => void;
}) {
  return (
    <div className="dseg">
      {options.map(([k, lab]) => (
        <button key={k} className={k === value ? 'on' : ''} onClick={() => onChange(k)}>{lab}</button>
      ))}
    </div>
  );
}

export function Check({ label, checked, onChange, color }: { label: React.ReactNode; checked: boolean; onChange: (b: boolean) => void; color?: string }) {
  return (
    <label className="dcheck">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {color && <span className="sw" style={{ background: color }} />}
      <span>{label}</span>
    </label>
  );
}

export function SgPicker({ sg, onChange }: { sg: SpaceGroupEntry; onChange: (s: SpaceGroupEntry) => void }) {
  return (
    <Field label="Space group" value={<span className="mono">No. {sg.number}</span>}>
      <div className="sgrow">
        <button className="dbtn" onClick={() => onChange(SPACE_GROUP_BY_NUMBER.get(((sg.number + 228) % 230) + 1)!)} aria-label="Previous">‹</button>
        <select value={sg.number} onChange={(e) => onChange(SPACE_GROUP_BY_NUMBER.get(Number(e.target.value))!)}>
          {SPACE_GROUPS_230.map((s) => <option key={s.number} value={s.number}>{s.number}. {ascii(s.hmPretty)}</option>)}
        </select>
        <button className="dbtn" onClick={() => onChange(SPACE_GROUP_BY_NUMBER.get((sg.number % 230) + 1)!)} aria-label="Next">›</button>
      </div>
    </Field>
  );
}
