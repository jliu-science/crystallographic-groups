import React, { useMemo, useState } from 'react';
import { More } from './More.tsx';
import { Magnet } from './Magnet.tsx';
import { ob } from '../lib/ob.tsx';
import {
  computeReciprocalOrbit,
  computeReflectionIntensity,
  diagnoseExtinction,
  type CrystalAtom,
} from '../crystallography/symmetryEngine.ts';
import type { Vec3 } from '../crystallography/types.ts';
import { describeOp, type GroupModel } from '../lib/model.ts';

export type Slice = 'hk0' | 'hk1' | 'h0l' | '0kl';

interface Props {
  m: GroupModel;
  atoms: CrystalAtom[];
  slice: Slice;
  onSlice: (s: Slice) => void;
  anomalous: boolean;
  onAnomalous: (b: boolean) => void;
}

const QMAX0 = 0.82;
const SIZE = 460;
const RAD = SIZE / 2 - 18;

function sliceHkl(slice: Slice, i: number, j: number): Vec3 {
  switch (slice) {
    case 'hk0': return [i, j, 0];
    case 'hk1': return [i, j, 1];
    case 'h0l': return [j, 0, i]; // l → right, h ↑: b* toward the viewer, as in the crystal's 'down b' view
    case '0kl': return [0, i, j];
  }
}
function axisNames(slice: Slice): [string, string] {
  switch (slice) {
    case 'hk0': case 'hk1': return ['h', 'k'];
    case 'h0l': return ['l', 'h'];
    case '0kl': return ['k', 'l'];
  }
}
const key = (h: Vec3) => `${h[0]},${h[1]},${h[2]}`;
const neg = (h: Vec3): Vec3 => [-h[0] || 0, -h[1] || 0, -h[2] || 0];
const fmt = (h: Vec3) => h.map((x) => (x < 0 ? `${-x}̅` : `${x}`)).join(' ');

export function ReciprocalLayer({ m, atoms, slice, onSlice, anomalous, onAnomalous }: Props) {
  const [showAbs, setShowAbs] = useState(true);
  const [picked, setPicked] = useState<Vec3 | null>(null);

  const { spots, frame } = useMemo(() => {
    const b = m.basis;
    const [u, v] = [sliceHkl(slice, 1, 0), sliceHkl(slice, 0, 1)];
    const off: Vec3 = slice === 'hk1' ? [0, 0, 1] : [0, 0, 0];
    const qu = b.hklToRecipCart([u[0] - off[0], u[1] - off[1], u[2] - off[2]]);
    const qv = b.hklToRecipCart([v[0] - off[0], v[1] - off[1], v[2] - off[2]]);
    const nu = Math.hypot(...qu);
    const e1 = qu.map((x) => x / nu);
    const d = qv[0] * e1[0] + qv[1] * e1[1] + qv[2] * e1[2];
    const t = [qv[0] - d * e1[0], qv[1] - d * e1[1], qv[2] - d * e1[2]];
    const nt = Math.hypot(t[0], t[1], t[2]);
    const e2 = t.map((x) => x / nt);
    // field of view: at least ~6 rows of spots, so a general (off-axis, off-diagonal) reflection is always in view (Fd3̄ …)
    const QMAX = Math.max(QMAX0, 6.5 * Math.max(nu, Math.hypot(...qv)));
    const N = Math.min(20, Math.ceil(QMAX / Math.min(nu, nt)) + 1);
    // true positions projected into the layer, centred on the projection of the layer's own origin (001 for hk1), as on
    // the Symmetry page; the disc is cut by in-plane distance, so monoclinic/triclinic hk1 layers are not off-centre
    const q0 = b.hklToRecipCart(off);
    const x0 = q0[0] * e1[0] + q0[1] * e1[1] + q0[2] * e1[2], y0 = q0[0] * e2[0] + q0[1] * e2[1] + q0[2] * e2[2];
    const list: Array<{ hkl: Vec3; x: number; y: number; I: number; absent: ReturnType<typeof diagnoseExtinction> }> = [];
    let Imax = 0;
    for (let i = -N; i <= N; i++) {
      for (let j = -N; j <= N; j++) {
        const hkl = sliceHkl(slice, i, j);
        if (hkl[0] === 0 && hkl[1] === 0 && hkl[2] === 0) continue;
        const q = b.hklToRecipCart(hkl);
        const x = q[0] * e1[0] + q[1] * e1[1] + q[2] * e1[2] - x0;
        const y = q[0] * e2[0] + q[1] * e2[1] + q[2] * e2[2] - y0;
        if (Math.hypot(x, y) > QMAX) continue;
        const absent = diagnoseExtinction(m.ops, hkl);
        const I = absent.kind === 'none' ? computeReflectionIntensity(atoms, hkl, q, anomalous).intensity : 0;
        if (I > Imax) Imax = I;
        list.push({ hkl, x, y, I, absent });
      }
    }
    return {
      spots: list.map((s) => ({ ...s, rel: Imax > 0 ? s.I / Imax : 0 })),
      frame: { vAngle: Math.atan2(nt, d), scale: RAD / QMAX },
      qmax: QMAX,
    };
  }, [m, atoms, slice, anomalous]);

  const byKey = useMemo(() => new Map(spots.map((s) => [key(s.hkl), s])), [spots]);

  // default selection: the strongest spot whose intensity class is smaller than its position class
  const autoPick = useMemo(() => {
    let best: Vec3 | null = null;
    let bestI = -1;
    let bestAny: Vec3 | null = null;
    let bestAnyI = -1;
    for (const s of spots) {
      if (s.absent.kind !== 'none' || s.rel < 0.05) continue;
      const nH = computeReciprocalOrbit(m.H, s.hkl).filter((h) => byKey.has(key(h))).length;
      const nI = computeReciprocalOrbit(anomalous ? m.P : m.L, s.hkl).filter((h) => byKey.has(key(h))).length;
      if (s.rel > bestAnyI) { bestAnyI = s.rel; bestAny = s.hkl; }
      if (nI < nH && s.rel > bestI) { bestI = s.rel; best = s.hkl; }
    }
    return best ?? bestAny;
  }, [spots, byKey, m, anomalous]);
  const pick = picked && byKey.has(key(picked)) ? picked : autoPick;
  const orbitH = pick ? new Set(computeReciprocalOrbit(m.H, pick).map(key)) : new Set<string>();
  const orbitI = pick ? new Set(computeReciprocalOrbit(anomalous ? m.P : m.L, pick).map(key)) : new Set<string>();
  const inLayer = (s: Set<string>) => [...s].filter((k) => byKey.has(k)).length;
  const pickSpot = pick ? byKey.get(key(pick)) : undefined;
  const mate = pick ? byKey.get(key(neg(pick))) : undefined;
  const [an1, an2] = axisNames(slice);
  const sc = frame.scale;
  const absentCount = spots.filter((s) => s.absent.kind !== 'none').length;

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <h2>Diffraction pattern · one reciprocal-lattice layer</h2>
          <p>Spot area ∝ |F(hkl)|² from an illustrative synthetic scattering model (equivalences and absences are exact). Click a spot to see its equivalents.</p>
        </div>
      </div>
      <div className="controls">
        <div className="seg" role="tablist" aria-label="Layer">
          {(['hk0', 'hk1', 'h0l', '0kl'] as Slice[]).map((s) => (
            <button key={s} className={s === slice ? 'on' : ''} onClick={() => onSlice(s)}>
              <span className="mono">{s}</span>
            </button>
          ))}
        </div>
        <label className="toggle" title="Uncalibrated synthetic dispersion preset; illustrates how Friedel’s law breaks in non-centrosymmetric crystals">
          <input type="checkbox" checked={anomalous} onChange={(e) => onAnomalous(e.target.checked)} />
          Anomalous scattering (illustrative)
        </label>
        <label className="toggle">
          <input type="checkbox" checked={showAbs} onChange={(e) => setShowAbs(e.target.checked)} />
          Mark absences
        </label>
      </div>

      <div className="spots-plot" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', justifyItems: 'center' }}>
        <svg viewBox={`${-SIZE / 2} ${-SIZE / 2} ${SIZE} ${SIZE}`} width="100%" style={{ maxWidth: 470 }}>
          <circle r={RAD} fill="var(--surface-2)" />
          <line x1={-RAD} y1={0} x2={RAD} y2={0} stroke="var(--line)" />
          {/* second in-plane axis drawn along its true direction (60° for hexagonal hk0, β* for monoclinic h0l) */}
          <line x1={-RAD * Math.cos(frame.vAngle)} y1={RAD * Math.sin(frame.vAngle)} x2={RAD * Math.cos(frame.vAngle)} y2={-RAD * Math.sin(frame.vAngle)} stroke="var(--line)" />
          {spots.map((s) => {
            const x = s.x * sc;
            const y = -s.y * sc;
            const k = key(s.hkl);
            const onClick = () => setPicked(s.hkl);
            const ringH = orbitH.has(k);
            const ringI = orbitI.has(k);
            let body: React.ReactNode;
            if (s.absent.kind !== 'none') {
              const col = s.absent.kind === 'centering' ? 'var(--lat)' : 'var(--sg)';
              body = showAbs ? (
                <g stroke={col} strokeWidth={1.5}>
                  <line x1={x - 3.5} y1={y - 3.5} x2={x + 3.5} y2={y + 3.5} />
                  <line x1={x - 3.5} y1={y + 3.5} x2={x + 3.5} y2={y - 3.5} />
                </g>
              ) : null;
            } else {
              const r = s.rel < 0.002 ? 0.9 : 1.4 + 8.2 * Math.sqrt(s.rel);
              body = <circle cx={x} cy={y} r={r} fill="var(--ink)" opacity={0.86} />;
            }
            return (
              <g key={k} onClick={onClick} style={{ cursor: 'pointer' }}>
                <circle cx={x} cy={y} r={11} fill="transparent" />
                {body}
                {ringH && <circle cx={x} cy={y} r={12.5} fill="none" stroke="var(--lat)" strokeWidth={1.3} strokeDasharray="3 2.5" />}
                {ringI && <circle cx={x} cy={y} r={10} fill="none" stroke={anomalous ? 'var(--pt)' : 'var(--laue)'} strokeWidth={2.2} />}
              </g>
            );
          })}
          <Magnet pts={spots.map((s) => ({ x: s.x * sc, y: -s.y * sc, label: s.hkl.map((v, i) => <tspan key={i} dx={i ? '0.3em' : undefined} style={v < 0 ? { textDecoration: 'overline' } : undefined}>{Math.abs(v)}</tspan>) }))}
            r={13} fs={14} sw={1.4} color="#ffffff" ripple={pickSpot ? { x: pickSpot.x * sc, y: -pickSpot.y * sc } : null} />
          <g stroke="var(--ink)" strokeWidth={1.8} fill="var(--ink)" pointerEvents="none">
            {[0, frame.vAngle].map((a, i) => {
              const L = 0.3 * RAD, c = Math.cos(a), s = -Math.sin(a);
              const tx = L * c, ty = L * s;
              return (
                <g key={i}>
                  <line x1={0} y1={0} x2={tx} y2={ty} />
                  <path d={`M${tx},${ty} L${tx - 7 * c + 3.5 * s},${ty - 7 * s - 3.5 * c} L${tx - 7 * c - 3.5 * s},${ty - 7 * s + 3.5 * c} Z`} stroke="none" />
                  <text x={tx + 14 * c} y={ty + 14 * s + 5} fontSize={16.5} fontWeight={700} textAnchor="middle" stroke="var(--surface-2)" strokeWidth={4} paintOrder="stroke" className="mono">{i ? an2 : an1}</text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      <div className="legend" style={{ marginTop: 6 }}>
        <span><svg width="22" height="22"><circle cx="11" cy="11" r="8" fill="none" stroke="var(--lat)" strokeWidth="1.3" strokeDasharray="3 2.5" /></svg>same position class (lattice group H)</span>
        <span><svg width="22" height="22"><circle cx="11" cy="11" r="7" fill="none" stroke={anomalous ? 'var(--pt)' : 'var(--laue)'} strokeWidth="2.2" /></svg>equal intensity ({anomalous ? 'point group P' : 'Laue group L'})</span>
        <span><svg width="14" height="14"><g stroke="var(--lat)" strokeWidth="1.5"><line x1="3" y1="3" x2="11" y2="11" /><line x1="3" y1="11" x2="11" y2="3" /></g></svg>centring absence</span>
        <span><svg width="14" height="14"><g stroke="var(--sg)" strokeWidth="1.5"><line x1="3" y1="3" x2="11" y2="11" /><line x1="3" y1="11" x2="11" y2="3" /></g></svg>screw / glide absence</span>
      </div>

      <div className="note" style={{ marginTop: 12 }}>
        {pickSpot ? (
          <>
            <b className="mono">hkl = ({ob(fmt(pickSpot.hkl))})</b>
            {pickSpot.absent.kind !== 'none' ? (
              <> is systematically absent, caused by the <b>{pickSpot.absent.causedByOp ? ob(describeOp(pickSpot.absent.causedByOp)) : ''}</b> <span className="mono">({pickSpot.absent.causedByOp?.xyz})</span>.</>
            ) : (
              <>
                {' '}· illustrative relative I = {(pickSpot.rel * 100).toFixed(1)}%
                {mate && <> · Friedel mate ({ob(fmt(mate.hkl))}): {(mate.rel * 100).toFixed(1)}% <span className="muted">(synthetic model)</span></>}
                <More label="Why these rings?"><p>In this layer the lattice makes <b className="c-lat">{inLayer(orbitH)}</b> spots geometrically equivalent, but only{' '}
                <b className={anomalous ? 'c-pt' : 'c-laue'}>{inLayer(orbitI)}</b> of them are guaranteed equal in intensity
                {anomalous ? ' (point group, Friedel’s law broken).' : ' (Laue group).'}</p></More>
              </>
            )}
          </>
        ) : (
          <>
            Click a spot to ring its equivalents.{absentCount > 0 && <> <b>{absentCount}</b> systematic absences in this layer.</>}
            <More label="What the rings mean">
              <p>Dashed rings: spots at lattice-equivalent positions (H). Solid rings: spots whose intensity must match (L, or P with anomalous scattering). When the two sets differ, the symmetry of the intensities (L, or P with anomalous scattering) is lower than the lattice group.</p>
            </More>
          </>
        )}
      </div>
    </div>
  );
}
