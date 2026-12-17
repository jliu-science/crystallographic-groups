import React from 'react';
import { ob, obs } from '../lib/ob.tsx';
import { matVec } from '../crystallography/symmetryEngine.ts';
import type { Matrix3x3, Vec3 } from '../crystallography/types.ts';
import type { CellBasis } from '../crystallography/symmetryEngine.ts';

interface Props {
  matrices: Matrix3x3[];
  basis: CellBasis;
  color: string;
  title: string;
  symbol: string;
  caption: string;
  seed?: Vec3;
}

const R = 92;
const PAD = 14;

/** Stereographic projection (projected along Cartesian z, i.e. viewed down c*; a and b lie in the xy plane) of the orbit of one general direction. */
export function Stereogram({ matrices, basis, color, title, symbol, caption, seed = [0.42, 0.17, 0.55] }: Props) {
  const pts = new Map<string, { x: number; y: number; up: boolean }>();
  for (const W of matrices) {
    const u = matVec(W, seed);
    const c = basis.fracToCart(u);
    const n = Math.hypot(c[0], c[1], c[2]);
    const x = c[0] / n;
    const y = c[1] / n;
    const z = c[2] / n;
    const up = z >= -1e-9;
    const f = 1 / (1 + Math.abs(z));
    const px = x * f * R;
    const py = -y * f * R;
    const key = `${px.toFixed(2)},${py.toFixed(2)},${up}`;
    if (!pts.has(key)) pts.set(key, { x: px, y: py, up });
  }
  const size = 2 * (R + PAD);
  const aDir = basis.aVec;
  const bDir = basis.bVec;
  const axis = (v: Vec3) => {
    const n = Math.hypot(v[0], v[1]);
    return [(v[0] / n) * R, (-v[1] / n) * R];
  };
  const [ax, ay] = axis(aDir);
  const [bx, by] = axis(bDir);
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span className="label" style={{ color }}>{title}</span>
        <span className="mono" style={{ fontWeight: 600, fontSize: 16, color }}>{obs(symbol)}</span>
      </div>
      <svg viewBox={`${-R - PAD} ${-R - PAD} ${size} ${size}`} width="100%" style={{ maxWidth: 230 }}>
        <circle r={R} fill="var(--surface)" stroke="var(--line-strong)" />
        <line x1={0} y1={0} x2={ax} y2={ay} stroke="var(--line)" />
        <line x1={0} y1={0} x2={bx} y2={by} stroke="var(--line)" />
        <text x={ax * 1.09} y={ay * 1.09 + 4.5} fontSize={12.5} fontWeight={600} textAnchor="middle" fill="var(--ink-2)">a</text>
        <text x={bx * 1.09} y={by * 1.09 + 4.5} fontSize={12.5} fontWeight={600} textAnchor="middle" fill="var(--ink-2)">b</text>
        <circle r={2} fill="var(--muted)" />
        {[...pts.values()].map((p, i) =>
          p.up ? (
            <circle key={i} cx={p.x} cy={p.y} r={4.6} fill={color} />
          ) : (
            <circle key={i} cx={p.x} cy={p.y} r={6.2} fill="none" stroke={color} strokeWidth={1.6} />
          )
        )}
      </svg>
      <div style={{ fontSize: 12.5, color: 'var(--ink-2)', textAlign: 'center' }}>
        <b className="mono" style={{ color }}>{matrices.length}</b> equivalent directions
      </div>
      <div style={{ fontSize: 12, color: 'var(--muted)', textAlign: 'center', maxWidth: 240 }}>{caption}</div>
    </div>
  );
}
