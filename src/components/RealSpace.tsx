import React, { useMemo, useState } from 'react';
import { More } from './More.tsx';
import { ob, obs } from '../lib/ob.tsx';
import type { CrystalAtom, MotifMode } from '../crystallography/symmetryEngine.ts';
import type { SeitzOp, Vec3 } from '../crystallography/types.ts';
import { describeOp, KIND_COLOR, type GroupModel } from '../lib/model.ts';
import { ELEMENT_LIST, ELEMENTS, type DispersionPreset, type ElementSym } from '../crystallography/scattering.ts';

type View = 'c' | 'b' | 'a';

interface Props {
  m: GroupModel;
  atoms: CrystalAtom[];
  motif: MotifMode;
  onMotif: (mm: MotifMode) => void;
  wyckoff: Vec3;
  onWyckoff: (v: Vec3) => void;
  hoverOp: string | null;
  onHoverOp: (id: string | null) => void;
  elems: [ElementSym, ElementSym, ElementSym];
  onElems: (e: [ElementSym, ElementSym, ElementSym]) => void;
  radiation: DispersionPreset;
  onRadiation: (r: DispersionPreset) => void;
}

const SIZE = 420;

function frameFor(view: View, m: GroupModel) {
  const b = m.basis;
  const vecs = { a: b.aVec, b: b.bVec, c: b.cVec };
  const order: Record<View, ['a' | 'b' | 'c', 'a' | 'b' | 'c', 'a' | 'b' | 'c']> = {
    c: ['a', 'b', 'c'],
    b: ['c', 'a', 'b'],
    a: ['b', 'c', 'a'],
  };
  const [p, q, v] = order[view];
  const vv = vecs[v];
  const nv = Math.hypot(...vv);
  const n = vv.map((x) => x / nv);
  const pp = vecs[p];
  const d = pp[0] * n[0] + pp[1] * n[1] + pp[2] * n[2];
  const e1raw = [pp[0] - d * n[0], pp[1] - d * n[1], pp[2] - d * n[2]];
  const ne1 = Math.hypot(e1raw[0], e1raw[1], e1raw[2]);
  const e1 = e1raw.map((x) => x / ne1);
  const e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
  const proj = (f: Vec3) => {
    const c = b.fracToCart(f);
    return {
      x: c[0] * e1[0] + c[1] * e1[1] + c[2] * e1[2],
      y: c[0] * e2[0] + c[1] * e2[1] + c[2] * e2[2],
      depth: c[0] * n[0] + c[1] * n[1] + c[2] * n[2],
    };
  };
  const axIdx = { a: 0, b: 1, c: 2 } as const;
  return { proj, p, q, v, pi: axIdx[p], qi: axIdx[q], vi: axIdx[v] };
}

export function RealSpace({ m, atoms, motif, onMotif, wyckoff, onWyckoff, hoverOp, onHoverOp, elems, onElems, radiation, onRadiation }: Props) {
  const [view, setView] = useState<View>('c');
  const fr = useMemo(() => frameFor(view, m), [view, m]);
  const opById = useMemo(() => new Map<string, SeitzOp>(m.ops.map((o) => [o.id, o])), [m]);

  // draw the cell plus neighbouring copies so that the lattice repeat is visible
  const shifts: Vec3[] = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const s: Vec3 = [0, 0, 0];
    s[fr.pi] = i;
    s[fr.qi] = j;
    shifts.push(s);
  }
  const corners = [
    [0, 0], [1, 0], [1, 1], [0, 1],
  ].map(([i, j]) => {
    const f: Vec3 = [0, 0, 0];
    f[fr.pi] = i;
    f[fr.qi] = j;
    return fr.proj(f);
  });
  const cxs = corners.map((c) => c.x);
  const cys = corners.map((c) => c.y);
  const minX = Math.min(...cxs), maxX = Math.max(...cxs);
  const minY = Math.min(...cys), maxY = Math.max(...cys);
  const span = Math.max(maxX - minX, maxY - minY) * 1.62;
  const scale = SIZE / span;
  const ox = (minX + maxX) / 2;
  const oy = (minY + maxY) / 2;
  const P = (pt: { x: number; y: number }) => ({ x: (pt.x - ox) * scale, y: -(pt.y - oy) * scale });

  // group atoms by the operation that generated them (one motif copy per op)
  const copies = useMemo(() => {
    const g = new Map<string, CrystalAtom[]>();
    for (const a of atoms) {
      for (const id of [a.opId, ...(a.alsoOps ?? [])]) {
        const arr = g.get(id) ?? [];
        arr.push(a);
        g.set(id, arr);
      }
    }
    return [...g.entries()];
  }, [atoms]);

  const radius = { lattice: 5, A: 7, B: 5.2, C: 4 } as const;
  const fill = { lattice: 'var(--lat)', A: 'var(--atomA)', B: 'var(--atomB)', C: 'var(--atomC)' } as const;

  const halfW = SIZE / 2;

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Crystal · real space</h2>
          <p>Projection of the cell and its neighbours. Every motif copy comes from one symmetry operation.</p>
        </div>
      </div>
      <div className="controls">
        <div className="seg" aria-label="Basis">
          {([
            ['bare', 'Lattice only'],
            ['single', '1 atom'],
            ['polar', '2 atoms'],
            ['chiral', '3 atoms'],
          ] as [MotifMode, string][]).map(([k, label]) => (
            <button key={k} className={motif === k ? 'on' : ''} onClick={() => onMotif(k)}>{label}</button>
          ))}
        </div>
        <div className="seg" aria-label="View direction">
          {(['c', 'b', 'a'] as View[]).map((v) => (
            <button key={v} className={view === v ? 'on' : ''} onClick={() => setView(v)}>down {v}</button>
          ))}
        </div>
      </div>

      {motif !== 'bare' && (
        <div className="controls elrow">
          <span className="label">Atoms</span>
          {(['A', 'B', 'C'] as const).slice(0, motif === 'single' ? 1 : motif === 'polar' ? 2 : 3).map((sp, i) => (
            <label key={sp} className="elpick">
              <span className="dot" style={{ background: motif === 'single' ? 'var(--ink-2)' : `var(--atom${sp})` }} />
              <select value={elems[i]} onChange={(e) => { const n = [...elems] as [ElementSym, ElementSym, ElementSym]; n[i] = e.target.value as ElementSym; onElems(n); }}>
                {ELEMENT_LIST.map((el) => <option key={el} value={el}>{el}</option>)}
              </select>
            </label>
          ))}
          <div className="seg" aria-label="Illustrative dispersion preset">
            {([['strong', 'Strong f″'], ['weak', 'Weak f″']] as [DispersionPreset, string][]).map(([r, label]) => (
              <button key={r} className={radiation === r ? 'on' : ''} onClick={() => onRadiation(r)} title="Uncalibrated synthetic dispersion preset">{label}</button>
            ))}
          </div>
          <span className="muted fine" title="Uncalibrated synthetic teaching model — not International Tables Vol. C coefficients">Illustrative f″ (synthetic): {elems.slice(0, motif === 'single' ? 1 : motif === 'polar' ? 2 : 3).map((el) => `${ELEMENTS[el][radiation][1].toFixed(2)} (${el})`).join(', ')}</span>
        </div>
      )}

      <div className="cell-plot" style={{ display: 'grid', justifyItems: 'center' }}>
        <svg viewBox={`${-halfW} ${-halfW} ${SIZE} ${SIZE}`} width="100%" style={{ maxWidth: 440 }}>
          <defs>
            <marker id="rs-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="var(--ink)" />
            </marker>
            <clipPath id="rs-clip"><rect x={-halfW + 6} y={-halfW + 6} width={SIZE - 12} height={SIZE - 12} rx={8} /></clipPath>
          </defs>
          <rect x={-halfW + 6} y={-halfW + 6} width={SIZE - 12} height={SIZE - 12} rx={8} fill="var(--surface-2)" />
          <g clipPath="url(#rs-clip)">
            {/* neighbouring cell outlines */}
            {shifts.map((s, si) => {
              const pts = corners.map((_, ci) => {
                const f: Vec3 = [...s] as Vec3;
                const [i, j] = [[0, 0], [1, 0], [1, 1], [0, 1]][ci];
                f[fr.pi] += i;
                f[fr.qi] += j;
                return P(fr.proj(f));
              });
              const isHome = s[fr.pi] === 0 && s[fr.qi] === 0;
              return (
                <polygon key={si} points={pts.map((p) => `${p.x},${p.y}`).join(' ')} fill="none"
                  stroke={isHome ? 'var(--lat)' : 'var(--line-strong)'} strokeWidth={isHome ? 1.6 : 0.8} />
              );
            })}
            {/* motif copies */}
            {shifts.map((s, si) => {
              const isHome = s[fr.pi] === 0 && s[fr.qi] === 0;
              if (!isHome && m.ops.length > 48) return null;
              return copies.map(([opId, group]) => {
                const op = opById.get(opId);
                const hl = hoverOp === opId;
                const dim = hoverOp && !hl ? 0.18 : isHome ? 1 : 0.32;
                const ref = group[0].frac;
                const pts = group.map((a) => {
                  // keep the motif in one piece: take the image of each atom nearest the first one
                  const u = a.frac.map((x, k) => x - Math.round(x - ref[k])) as Vec3;
                  const f: Vec3 = [u[0] + s[0], u[1] + s[1], u[2] + s[2]];
                  return { a, ...P(fr.proj(f)) };
                });
                const improper = op?.det === -1;
                return (
                  <g key={`${si}-${opId}`} opacity={dim} onMouseEnter={isHome && op ? () => onHoverOp(opId) : undefined} onMouseLeave={isHome ? () => onHoverOp(null) : undefined}>
                    {pts.length >= 2 && (
                      <polygon points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
                        fill={pts.length >= 3 ? (improper ? 'var(--pt-soft)' : 'var(--laue-soft)') : 'none'}
                        stroke={improper ? 'var(--pt)' : 'var(--laue)'} strokeWidth={hl ? 2.2 : 1.2} />
                    )}
                    {pts.map((p) => (
                      <circle key={p.a.id} cx={p.x} cy={p.y} r={radius[p.a.species]} fill={motif === 'single' ? (improper ? 'var(--pt)' : 'var(--laue)') : fill[p.a.species]}
                        stroke="var(--surface)" strokeWidth={1} />
                    ))}
                    {isHome && motif !== 'bare' && m.ops.length <= 24 && pts[0] && (() => {
                      const cx = pts.reduce((acc, q) => acc + q.x, 0) / pts.length;
                      const cy = pts.reduce((acc, q) => acc + q.y, 0) / pts.length;
                      let ux = pts[0].x - cx, uy = pts[0].y - cy;
                      const ul = Math.hypot(ux, uy);
                      if (ul > 1e-3) { ux /= ul; uy /= ul; } else { ux = pts[0].x >= 0 ? 0.75 : -0.75; uy = -0.66; }
                      const lx = pts[0].x + ux * 15;
                      const ly = pts[0].y + uy * 15 + 4;
                      const anchor = ux > 0.25 ? 'start' : ux < -0.25 ? 'end' : 'middle';
                      return (
                        <text x={lx} y={ly} textAnchor={anchor} fontSize={12} fontWeight={600} fill="var(--ink-2)" stroke="var(--surface-2)" strokeWidth={3.2} paintOrder="stroke" className="mono">
                          {formatHeight(pts[0].a.frac[fr.vi])}
                        </text>
                      );
                    })()}
                  </g>
                );
              });
            })}
          </g>
          {/* crystal axes from the origin of the home cell */}
          {(() => {
            const o = P(fr.proj([0, 0, 0]));
            const tip = (axis: number) => {
              const f: Vec3 = [0, 0, 0];
              f[axis] = 1.15;
              return P(fr.proj(f));
            };
            const tp = tip(fr.pi);
            const tq = tip(fr.qi);
            const lab = (t: { x: number; y: number }) => {
              const dx = t.x - o.x, dy = t.y - o.y, L = Math.hypot(dx, dy) || 1;
              return {
                x: Math.max(-halfW + 18, Math.min(halfW - 18, t.x + (dx / L) * 14)),
                y: Math.max(-halfW + 22, Math.min(halfW - 18, t.y + (dy / L) * 14 + 5)),
              };
            };
            const lp = lab(tp), lq = lab(tq);
            return (
              <g className="rs-axes">
                <line x1={o.x} y1={o.y} x2={tp.x} y2={tp.y} stroke="var(--ink)" strokeWidth={2.4} markerEnd="url(#rs-arrow)" />
                <line x1={o.x} y1={o.y} x2={tq.x} y2={tq.y} stroke="var(--ink)" strokeWidth={2.4} markerEnd="url(#rs-arrow)" />
                <text x={lp.x} y={lp.y} fontSize={16} fontWeight={700} fontStyle="italic" textAnchor="middle" fill="var(--ink)">{fr.p}</text>
                <text x={lq.x} y={lq.y} fontSize={16} fontWeight={700} fontStyle="italic" textAnchor="middle" fill="var(--ink)">{fr.q}</text>
                <circle cx={o.x - 15} cy={o.y + 15} r={7} fill="var(--surface)" stroke="var(--ink)" strokeWidth={1.6} />
                <circle cx={o.x - 15} cy={o.y + 15} r={2} fill="var(--ink)" />
                <text x={o.x - 27} y={o.y + 20} fontSize={16} fontWeight={700} fontStyle="italic" textAnchor="end" fill="var(--ink)">{fr.v}</text>
              </g>
            );
          })()}
          <text x={-halfW + 16} y={halfW - 14} fontSize={13} fontWeight={500} fill="var(--ink-2)">
            {fr.v} toward you · numbers = height
          </text>
        </svg>
      </div>

      {motif !== 'bare' && (
        <>
          <div className="legend" style={{ marginBottom: 10 }}>
            <span><span className="dot" style={{ background: 'var(--laue)' }} />proper copy</span>
            <span><span className="dot" style={{ background: 'var(--pt)' }} />mirror-image copy</span>
          </div>
          <More label="Reading the crystal">
            <p>A projection down {view}: the cell and its neighbours. {view} points toward you; the small numbers are atom heights along {view}.</p>
            {motif !== 'single' && <p>Atoms of one copy are joined by a polygon; its colour tells the handedness.</p>}
            <p>Proper copies come from rotations and screws; mirror-image copies from inversion, mirrors, glides and rotoinversions.</p>
          </More>
          <div className="atom-sliders" style={{ display: 'grid', gap: 4 }}>
            <div className="label">Position of the first atom (x, y, z)</div>
            {(['x', 'y', 'z'] as const).map((n, i) => (
              <div className="slider" key={n}>
                <span className="mono muted">{n}</span>
                <input type="range" min={0} max={1} step={0.01} value={wyckoff[i]}
                  onChange={(e) => {
                    const v: Vec3 = [...wyckoff] as Vec3;
                    v[i] = Number(e.target.value);
                    onWyckoff(v);
                  }} />
                <span className="mono">{wyckoff[i].toFixed(2)}</span>
              </div>
            ))}
          </div>
        </>
      )}
      {motif === 'bare' && (
        <div className="note">Lattice only: every group collapses to <b className="c-lat">{obs(m.holoPretty)}</b>.</div>
      )}
    </div>
  );
}

function formatHeight(z: number) {
  return z.toFixed(2).replace(/^0/, '');
}

export function OpsTable({ m, hoverOp, onHoverOp }: { m: GroupModel; hoverOp: string | null; onHoverOp: (id: string | null) => void }) {
  const ops = m.ops;
  const nCent = ops.filter((o) => o.kind === 'translation').length + 1;
  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Symmetry operations of <span className="mono c-sg">{obs(m.sg.hmPretty)}</span></h2>
          <p>{ops.length} operations per cell{nCent > 1 ? ` (${ops.length / nCent} × ${nCent} centring vectors)` : ''}. Hover a row to highlight its copy in the crystal.</p>
        </div>
      </div>
      <div style={{ maxHeight: 360, overflow: 'auto' }}>
        <table className="ops">
          <thead>
            <tr><th>#</th><th>Coordinates</th><th>Operation</th><th>In point group P</th></tr>
          </thead>
          <tbody>
            {ops.map((op, i) => (
              <tr key={op.id} onMouseEnter={() => onHoverOp(op.id)} onMouseLeave={() => onHoverOp(null)}
                style={hoverOp === op.id ? { background: 'var(--surface-2)' } : undefined}>
                <td className="muted mono">{i + 1}</td>
                <td className="mono">{op.xyz}</td>
                <td><span className="dot" style={{ background: KIND_COLOR[op.kind] }} />{ob(describeOp(op))}</td>
                <td className="muted">{ob(pointImage(op))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="legend" style={{ marginTop: 10 }}>
        <span><span className="dot" style={{ background: 'var(--sg)' }} />screw / glide: has a translation part, exists only in G</span>
        <span><span className="dot" style={{ background: 'var(--pt)' }} />rotation, mirror, rotoinversion</span>
        <span><span className="dot" style={{ background: 'var(--laue)' }} />inversion</span>
        <span><span className="dot" style={{ background: 'var(--lat)' }} />centring translation</span>
      </div>
    </div>
  );
}

export function pointImage(op: SeitzOp): string {
  switch (op.kind) {
    case 'identity':
    case 'translation':
      return '1';
    case 'screw':
      return `${op.order}`;
    case 'rotation':
      return `${op.order}`;
    case 'glide':
      return 'm';
    case 'inversion':
      return '1̄';
    case 'rotoinversion':
      return op.symbol;
    case 'mirror':
      return 'm';
    default:
      return `${op.order}`;
  }
}
