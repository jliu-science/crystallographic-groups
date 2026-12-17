import { pc, pcRGB } from '../lib/palette.ts';
import { More } from '../components/More.tsx';
import { Magnet } from '../components/Magnet.tsx';
import React, { useEffect, useMemo, useState } from 'react';
import { ob, obs } from '../lib/ob.tsx';
import { buildUnitCellAtoms, computeReflectionIntensity, diagnoseExtinction, type MotifMode } from '../crystallography/symmetryEngine.ts';
import type { Matrix3x3, SpaceGroupEntry, Vec3 } from '../crystallography/types.ts';
import type { DispersionPreset, ElementSym } from '../crystallography/scattering.ts';
import { groupModel } from '../lib/model.ts';
import { cartOps } from '../lib/sym3d.ts';
import { SgBig, SimShell } from '../components/SimShell.tsx';

/**
 * Symmetry read the way a crystallographer reads it: on photographs of reciprocal-lattice layers (precession-style).
 * Each spot is one reflection, its size the intensity. Pick (or drag) one spot: the group's operations send it to its
 * equivalents one at a time, the mirror lines and rotation points of the layer appear as they are used, and with
 * Check intensities every equivalent that is not as strong as the picked spot is ringed in red.
 */
type G = 'P' | 'L' | 'H';
const COL = { P: pc('#c99bff'), L: pc('#4fdcaa'), H: pc('#7fb2ff'), au: pc('#ffb547'), bad: pc('#ff4d3d') };
const LAYERS = [
  { ax: 2, u: 0, v: 1 }, // hkn
  { ax: 1, u: 2, v: 0 }, // hnl: l → right, h ↑, so b* points at the viewer, as in the crystal's 'down b' view
  { ax: 0, u: 1, v: 2 }, // nkl
];
const IDX = 'hkl';
const layerName = (li: number, n: number) => [0, 1, 2].map((i) => (i === LAYERS[li].ax ? String(n) : IDX[i])).join('');
// image of reflection h under the operation W: h' = h W⁻¹ (row vector), so 4⁺ turns the photo anticlockwise seen down c
const inv3 = (W: Matrix3x3): Matrix3x3 => {
  const [[a, b, c], [d, e, f], [g, h, i]] = W;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g, det = a * A + b * B + c * C;
  return [[A / det, -(b * i - c * h) / det, (b * f - c * e) / det], [B / det, (a * i - c * g) / det, -(a * f - c * d) / det], [C / det, -(a * h - b * g) / det, (a * e - b * d) / det]] as Matrix3x3;
};
const img = (h: Vec3, W: Matrix3x3): Vec3 => { const V = inv3(W); return [0, 1, 2].map((j) => Math.round(V[0][j] * h[0] + V[1][j] * h[1] + V[2][j] * h[2]) + 0) as Vec3; };
const key = (h: Vec3) => h.join(',');
/** the index rule of an operation, (h k l) → h W⁻¹, e.g. "−k, h−k, l" (reciprocal indices, not x, y, z) */
const hklRule = (W: Matrix3x3) => {
  const V = inv3(W), n = ['h', 'k', 'l'];
  return [0, 1, 2].map((j) => {
    let t = '';
    for (let i = 0; i < 3; i++) { const c = Math.round(V[i][j]); if (!c) continue; t += (c < 0 ? '−' : t ? '+' : '') + (Math.abs(c) > 1 ? Math.abs(c) : '') + n[i]; }
    return t || '0';
  }).join(', ');
};
const fmt = (h: Vec3) => h.map((x) => (x < 0 ? `${-x}̅` : String(x))).join(' ');
type V2 = [number, number];
const hklSvg = (h: Vec3) => h.map((x, i) => <tspan key={i} dx={i ? '0.28em' : undefined} style={x < 0 ? { textDecoration: 'overline' } : undefined}>{Math.abs(x)}</tspan>);

function useLayerGeom(m: ReturnType<typeof groupModel>, li: number, n: number) {
  return useMemo(() => {
    const L = LAYERS[li];
    const unit = (i: number): Vec3 => [0, 1, 2].map((j) => (j === i ? 1 : 0)) as Vec3;
    const p1 = m.basis.hklToRecipCart(unit(L.u)), p2 = m.basis.hklToRecipCart(unit(L.v));
    const len = (a: Vec3) => Math.hypot(...a);
    const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const e1 = p1.map((x) => x / len(p1)) as Vec3;
    const t = p2.map((x, i) => x - dot(p2, e1) * e1[i]) as Vec3;
    const e2 = t.map((x) => x / len(t)) as Vec3;
    const to2 = (h: Vec3): V2 => { const q = m.basis.hklToRecipCart(h); return [dot(q, e1), -dot(q, e2)]; };
    const qmax = 6.5 * Math.max(len(p1), len(p2));
    const nodes: { h: Vec3; p: V2 }[] = [];
    const c0 = to2([0, 1, 2].map((i) => (i === L.ax ? n : 0)) as Vec3);
    for (let a = -16; a <= 16; a++) for (let b = -16; b <= 16; b++) {
      const h = [0, 0, 0] as Vec3; h[L.u] = a; h[L.v] = b; h[L.ax] = n;
      const p = to2(h);
      if (Math.hypot(p[0] - c0[0], p[1] - c0[1]) > qmax) continue;
      if (!a && !b && !n) continue;
      nodes.push({ h, p: [(p[0] - c0[0]) / qmax, (p[1] - c0[1]) / qmax] }); // centred on the layer origin (001 for hk1)
    }
    const s1 = len(p1) / qmax, s2 = (len(t)) / qmax; // spacing along the two directions
    const spacing = Math.min(s1, s2);
    const axisDir = (i: number): V2 => { const p = to2(unit(i)); const l = Math.hypot(...p); return [p[0] / l, p[1] / l]; };
    return { nodes, to2: (h: Vec3): V2 => { const p = to2(h); return [(p[0] - c0[0]) / qmax, (p[1] - c0[1]) / qmax]; }, spacing, d1: axisDir(L.u), d2: axisDir(L.v), L };
  }, [m, li, n]);
}

/** the 2D action of an op on a layer through its origin (null when the op does not keep the layer plane) */
function planeAction(W: Matrix3x3, li: number, to2: (h: Vec3) => V2) {
  const { ax, u, v } = LAYERS[li];
  if (W[u][ax] !== 0 || W[v][ax] !== 0) return null;
  const eu = [0, 0, 0] as Vec3; eu[u] = 1; const ev = [0, 0, 0] as Vec3; ev[v] = 1;
  const P = [to2(eu), to2(ev)], Q = [to2(img(eu, W)), to2(img(ev, W))];
  // L = Q P^-1 (columns)
  const det = P[0][0] * P[1][1] - P[1][0] * P[0][1];
  const Pi = [[P[1][1] / det, -P[1][0] / det], [-P[0][1] / det, P[0][0] / det]]; // inverse of [[P0x,P1x],[P0y,P1y]]
  const Lm = [0, 1].map((r) => [0, 1].map((c) => Q[0][r] * Pi[0][c] + Q[1][r] * Pi[1][c]));
  const d = Lm[0][0] * Lm[1][1] - Lm[0][1] * Lm[1][0];
  if (d > 0) {
    const ang = Math.atan2(Lm[1][0], Lm[0][0]);
    return { kind: 'rot' as const, order: Math.abs(ang) < 1e-3 ? 1 : Math.round((2 * Math.PI) / Math.abs(ang)) };
  }
  const a: V2 = [Lm[0][0] + 1, Lm[1][0]], b: V2 = [Lm[0][1], Lm[1][1] + 1];
  const vv = Math.hypot(...a) > Math.hypot(...b) ? a : b;
  return { kind: 'mirror' as const, angle: Math.atan2(vv[1], vv[0]) };
}

function glyph(order: number, r: number, color: string) {
  if (order === 2) return <ellipse rx={r * 0.55} ry={r} fill={color} />;
  const pts = Array.from({ length: order }, (_, i) => { const a = -Math.PI / 2 + (2 * Math.PI * i) / order; return `${r * Math.cos(a)},${r * Math.sin(a)}`; }).join(' ');
  return <polygon points={pts} fill={color} />;
}

export function SymmetryLayers({ sg, setSg, wyckoff, elems, radiation }: {
  elems: [ElementSym, ElementSym, ElementSym]; radiation: DispersionPreset;
  sg: SpaceGroupEntry; setSg: (s: SpaceGroupEntry) => void; motif: MotifMode; setMotif: (m: MotifMode) => void;
  wyckoff: Vec3; loadExample: (i: number) => void;
}) {
  const m = useMemo(() => groupModel(sg), [sg]);
  const [grp, setGrp] = useState<G>('L');
  const [anomalous, setAnomalous] = useState(false);
  const [check, setCheck] = useState(false);
  const [main, setMain] = useState(0);
  const [layerN, setLayerN] = useState<[number, number, number]>([0, 0, 0]);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const atoms = useMemo(() => buildUnitCellAtoms(sg, 'chiral', wyckoff, 1, elems, radiation), [sg, wyckoff, elems, radiation]);
  const mats: Record<G, Matrix3x3[]> = { P: m.P, L: m.L, H: m.H };
  const gColor = COL[grp];
  const orders = { P: m.P.length, L: m.L.length, H: m.H.length };
  const ops = useMemo(() => cartOps(mats[grp], m.basis), [m, grp]);
  const n = ops.length, last = n - 1, done = step >= last;
  const groupName = grp === 'H' ? 'lattice group' : grp === 'L' ? 'Laue group' : 'point group';
  const groupSym = grp === 'H' ? m.holoPretty : grp === 'L' ? m.lauePretty : m.pgPretty;

  const geoms = [useLayerGeom(m, 0, layerN[0]), useLayerGeom(m, 1, layerN[1]), useLayerGeom(m, 2, layerN[2])];

  // intensities, cached per reflection
  const Ifn = useMemo(() => {
    const cache = new Map<string, number>();
    return (h: Vec3) => {
      const k = key(h); let v = cache.get(k);
      if (v === undefined) {
        v = diagnoseExtinction(m.ops, h).kind !== 'none' ? 0 : computeReflectionIntensity(atoms, h, m.basis.hklToRecipCart(h), anomalous).intensity;
        cache.set(k, v);
      }
      return v;
    };
  }, [m, atoms, anomalous]);
  const Imax = useMemo(() => Math.max(1e-9, ...geoms.flatMap((g) => g.nodes.map((nd) => Ifn(nd.h)))), [geoms[0], geoms[1], geoms[2], Ifn]);

  // the picked spot
  const pickDefault = (li: number, nn: number): Vec3 => {
    const L = LAYERS[li]; let best: Vec3 = [0, 0, 0]; let bi = -1;
    // a general spot (not on an axis or diagonal) that is NOT systematically absent: an absent spot 1 would make every
    // equivalent "equal" (0 = 0) and fake a higher symmetry (Fd3̄, Fddd …). Widen the search until one is found.
    const nodes = geoms[li].nodes;
    for (const R of [4, 99]) {
      for (const nd of nodes) {
        const h = nd.h, a = h[L.u], b = h[L.v];
        if (h[L.ax] !== nn || a < 1 || a > R || !b || Math.abs(b) > R || Math.abs(a) === Math.abs(b)) continue;
        const I = Ifn(h); if (I <= 1e-6 * Imax) continue;
        const v = I / Math.hypot(a, b) ** 0.5;
        if (v > bi) { bi = v; best = h; }
      }
      if (bi > 0) break;
    }
    return best;
  };
  const [sel, setSel] = useState<Vec3>(() => [2, 1, 0]);
  useEffect(() => { setSel(pickDefault(main, layerN[main])); }, [m, main, layerN, Ifn]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setStep(0); setPlaying(true); }, [ops, main]);

  // playback
  const stepMs = Math.max(350, Math.min(1100, 8000 / Math.max(1, n)));
  useEffect(() => {
    if (!playing) return;
    if (step >= last) { setPlaying(false); return; }
    const id = window.setTimeout(() => setStep((s) => Math.min(last, s + 1)), step === 0 ? 1000 : stepMs);
    return () => window.clearTimeout(id);
  }, [playing, step, last, stepMs]);

  const I0 = Ifn(sel);
  // "not as strong": judged relative to the pair itself, not to the strongest spot (Bijvoet differences are a few %)
  const differs = (I: number) => Math.max(I, I0) > 1e-6 * Imax && Math.abs(I - I0) > 0.003 * Math.max(I, I0);
  const eq = ops.map((o) => { const h = img(sel, o.W); const I = Ifn(h); return { h, I, bad: differs(I) }; });
  // centric reflection: its Friedel mate is already a point-group equivalent, so f″ cannot make them differ
  const centric = m.P.some((W) => key(img(sel, W)) === key(sel.map((x) => -x) as Vec3));
  const upTo = done ? last : step;
  const nDistinct = new Set(eq.map((e) => key(e.h))).size;
  const nBad = new Set(eq.filter((e) => e.bad).map((e) => key(e.h))).size;

  // ---------- one layer photograph ----------
  const photo = (li: number, big: boolean) => {
    const g = geoms[li]; const nn = layerN[li]; const L = LAYERS[li];
    const rmax = Math.max(0.006, Math.min(0.06, g.spacing * 0.46));
    const onPtr = (e: React.PointerEvent) => {
      if (!big || (e.type === 'pointermove' && e.buttons !== 1)) return;
      const svg = e.currentTarget as SVGSVGElement;
      const transform = svg.getScreenCTM();
      if (!transform) return;
      const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(transform.inverse());
      let best = g.nodes[0], bd = Infinity;
      for (const nd of g.nodes) { const d = (nd.p[0] - x) ** 2 + (nd.p[1] - y) ** 2; if (d < bd) { bd = d; best = nd; } }
      if (best && key(best.h) !== key(sel)) { setSel(best.h); if (e.type === 'pointerdown') { setPlaying(false); setStep(last); } }
    };
    // symmetry elements used so far (zero layers only)
    const mirrors: number[] = []; let rot = 1;
    // also on non-zero layers: an op that fixes 00n (axis along the layer normal, or a mirror containing it) keeps the
    // layer and acts on it about the layer origin, which is the centre of the photo
    const z0 = g.to2([0, 0, 0]);
    const lin = (h: Vec3): V2 => { const p = g.to2(h); return [p[0] - z0[0], p[1] - z0[1]]; };
    const eAx = [0, 0, 0] as Vec3; eAx[L.ax] = 1;
    for (let k = 1; k <= upTo; k++) {
      if (nn !== 0 && key(img(eAx, ops[k].W)) !== key(eAx)) continue;
      const a = planeAction(ops[k].W, li, lin);
      if (!a) continue;
      if (a.kind === 'rot') rot = Math.max(rot, a.order);
      else if (!mirrors.some((x) => Math.abs(Math.sin(x - a.angle)) < 1e-3)) mirrors.push(a.angle);
    }
    // rings: copies of the picked spot that land in this layer
    const rings = new Map<string, { p: V2; h: Vec3; ks: number[]; improper: boolean; bad: boolean }>();
    for (let k = 0; k <= upTo; k++) {
      const e = eq[k]; if (e.h[L.ax] !== nn) continue;
      const kk = key(e.h); const r = rings.get(kk);
      if (r) { r.ks.push(k); continue; }
      rings.set(kk, { p: g.to2(e.h), h: e.h, ks: [k], improper: ops[k].det < 0, bad: check && e.bad });
    }
    const cur = !done && step > 0 ? eq[step] : null;
    const curIn = cur && cur.h[L.ax] === nn;
    const p0 = g.to2(sel); const selIn = sel[L.ax] === nn;
    const fs = big ? 0.056 : 0.082;
    return (
      <svg key={li} className={`ly-photo ${big ? 'big' : 'thumb'}`} viewBox="-1.05 -1.05 2.1 2.1" onPointerDown={onPtr} onPointerMove={onPtr}
        onClick={big ? undefined : () => setMain(li)} role={big ? 'img' : 'button'} aria-label={`Layer ${layerName(li, nn)}`}>
        <defs>
          <radialGradient id={`spot${li}`}><stop offset="0" stopColor="#ffffff" /><stop offset="0.55" stopColor="#dfe6ef" stopOpacity="0.9" /><stop offset="1" stopColor="#9fb0c4" stopOpacity="0" /></radialGradient>
        </defs>
        <circle className="ly-disc" r="1.02" fill="var(--st-vp-solid, #080e15)" stroke="var(--st-vp-line, #2b313a)" strokeWidth="0.006" />
        {mirrors.map((a, i) => <line key={i} x1={-1.02 * Math.cos(a)} y1={-1.02 * Math.sin(a)} x2={1.02 * Math.cos(a)} y2={1.02 * Math.sin(a)} stroke={gColor} strokeOpacity="0.75" strokeWidth={big ? 0.007 : 0.012} />)}
        {g.nodes.map((nd) => {
          const I = Ifn(nd.h);
          if (I <= 1e-6 * Imax) return <circle key={key(nd.h)} cx={nd.p[0]} cy={nd.p[1]} r={rmax * 0.16} fill="none" stroke={'#3a414b'} strokeWidth={0.003} />;
          const r = Math.max(rmax * 0.16, rmax * Math.sqrt(I / Imax) * 1.25);
          return <circle key={key(nd.h)} cx={nd.p[0]} cy={nd.p[1]} r={r} fill={`url(#spot${li})`} />;
        })}
        {/* origin and the two axes */}
        <circle r={0.012} fill={'#6b7480'} />
        {[g.d1, g.d2].map((d, i) => {
          const nrm: V2 = [-d[1], d[0]];
          return (
            <g key={i} stroke={'#6b7480'} strokeWidth={0.005}>
              <line x1={0} y1={0} x2={d[0] * 0.14} y2={d[1] * 0.14} />
              {big && <text x={d[0] * 0.175 + nrm[0] * 0.032} y={d[1] * 0.175 + nrm[1] * 0.032 + 0.016} fill={'#b8c2d0'} stroke="var(--st-vp-solid, #080e15)" strokeWidth={0.012} paintOrder="stroke" fontSize={0.052} fontWeight={600} textAnchor="middle">{IDX[i ? L.v : L.u]}</text>}
            </g>
          );
        })}
        {rot > 1 && <g opacity={0.95}>{glyph(rot, big ? 0.03 : 0.05, gColor)}</g>}
        {[...rings.values()].map((r, i) => {
          const isSel = r.ks[0] === 0;
          const c = r.bad ? COL.bad : isSel ? COL.au : gColor;
          const rr = rmax * 1.55 + (big ? 0.012 : 0.02);
          return (
            <g key={i}>
              {isSel && <circle cx={r.p[0]} cy={r.p[1]} r={rr} fill="none" stroke={'#07060d'} strokeWidth={big ? 0.02 : 0.03} />}
              <circle cx={r.p[0]} cy={r.p[1]} r={rr} fill="none" stroke={c} strokeWidth={big ? 0.008 : 0.014} strokeDasharray={!isSel && r.improper ? `${rr * 0.5} ${rr * 0.32}` : undefined} />
              {big && <text x={r.p[0]} y={r.p[1] - rr - 0.014} textAnchor="middle" fill={c} fontSize={fs} fontWeight={600} paintOrder="stroke" stroke="var(--st-vp-solid, #080e15)" strokeWidth={0.014}>{hklSvg(r.h)}</text>}
            </g>
          );
        })}
        {big && curIn && selIn && cur && key(cur.h) !== key(sel) && (() => {
          const p1 = g.to2(cur.h); const dx = p1[0] - p0[0], dy = p1[1] - p0[1]; const l = Math.hypot(dx, dy);
          const sh = rmax * 1.6 + 0.02; const a: V2 = [p0[0] + (dx / l) * sh, p0[1] + (dy / l) * sh], b: V2 = [p1[0] - (dx / l) * sh, p1[1] - (dy / l) * sh];
          const ang = Math.atan2(dy, dx); const hl = 0.035;
          const opsym = ops[step].symbol.replace(/\s*\[.*$/, '').replace(/\s*⊥.*$/, '');
          return (
            <g>
              <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={cur.bad && check ? COL.bad : gColor} strokeWidth={0.008} />
              <text x={(a[0] + b[0]) / 2 + (dy / l) * 0.055} y={(a[1] + b[1]) / 2 - (dx / l) * 0.055 + 0.016} textAnchor="middle" fill={gColor} fontSize={0.054} fontWeight={600} paintOrder="stroke" stroke="var(--st-vp-solid, #080e15)" strokeWidth={0.016}>{opsym}</text>
              <polygon points={`${b[0]},${b[1]} ${b[0] - hl * Math.cos(ang - 0.4)},${b[1] - hl * Math.sin(ang - 0.4)} ${b[0] - hl * Math.cos(ang + 0.4)},${b[1] - hl * Math.sin(ang + 0.4)}`} fill={cur.bad && check ? COL.bad : gColor} />
            </g>
          );
        })()}
        {big && <Magnet pts={g.nodes.map((nd) => ({ x: nd.p[0], y: nd.p[1], label: hklSvg(nd.h) }))} r={rmax * 1.55 + 0.012} fs={0.054} sw={0.006} color={'#ffffff'} ripple={selIn ? { x: p0[0], y: p0[1] } : null} />}
        {!big && <text x={-1.0} y={-0.84} fill={'#eef0f3'} fontSize={0.165} fontWeight={600}>{layerName(li, nn)}</text>}
      </svg>
    );
  };

  const cur = ops[Math.min(step, last)];
  const e = eq[Math.min(step, last)];
  const mainL = LAYERS[main];
  let story: React.ReactNode;
  if (n === 1) story = <>Only the identity: no spot has an equivalent.</>;
  else if (step === 0) story = <>Spot <b style={{ color: COL.au }}>1</b> is ({fmt(sel)}). Drag it anywhere on the big photo. Now watch where the {groupName} sends it.</>;
  else if (!done) {
    const inMain = e.h[mainL.ax] === layerN[main];
    story = <><b className="mono" style={{ color: gColor }}>{obs(cur.symbol)}</b> sends ({fmt(sel)}) to <b style={{ color: check && e.bad ? COL.bad : gColor }}>({fmt(e.h)})</b>{key(e.h) === key(sel) ? ', the spot itself' : inMain ? '' : `, off this layer (into ${layerName(main, e.h[mainL.ax])})`}{cur.det < 0 ? ' (a mirror-image copy, dashed)' : ''}.{check && e.bad ? <> Not as strong: <b style={{ color: COL.bad }}>≠</b>.</> : ''}</>;
  } else if (!check) story = <>{n} operations, {nDistinct} different spots: these all must have the same intensity if the crystal has {obs(groupSym)}. Do they? Turn on <b>Check intensities</b>.</>;
  else story = nBad
    ? <>Red rings ({nBad} of {nDistinct}): not as strong as spot 1. The {groupName} {obs(groupSym)} is more symmetry than the intensities have.</>
    : <>No red ring: every equivalent is as strong as spot 1. The intensities have the symmetry of {obs(groupSym)}.{anomalous && centric && !m.isCentro ? <> But spot 1 is centric (its Friedel mate is already a point-group equivalent), so anomalous scattering cannot split it here: pick another spot or try the hk1 layer.</> : ''}</>;

  const band = (
    <>
      <SgBig sg={sg} onChange={setSg} />
      <div className="sb-chain" role="tablist" aria-label="Equivalents under">
        {(['H', 'L', 'P'] as G[]).map((g, i) => (
          <React.Fragment key={g}>
            {i > 0 && <span className="lx-sup" aria-hidden>⊇</span>}
            <button role="tab" aria-selected={grp === g} className={`sb-g ${grp === g ? 'on' : ''}`} style={{ ['--c' as string]: COL[g] }} onClick={() => setGrp(g)}>
              <span className="lx-k">{g}</span>
              <span className="lx-gs"><b>{obs(g === 'H' ? m.holoPretty : g === 'L' ? m.lauePretty : m.pgPretty)}</b><small>{g === 'H' ? 'Lattice' : g === 'L' ? 'Laue' : 'Point'} group · {orders[g]} ops</small></span>
            </button>
          </React.Fragment>
        ))}
      </div>
    </>
  );
  const bandTools = (
    <>
      {([['Anomalous (illustrative)', anomalous, setAnomalous], ['Check intensities', check, setCheck]] as [string, boolean, (b: boolean) => void][]).map(([lab, v, set]) => (
        <button key={lab} className={`sb-chip ${v ? 'on' : ''}`} aria-pressed={v} onClick={() => set(!v)} title={lab.startsWith('Anomalous') ? 'Add illustrative synthetic anomalous dispersion (f″) to the spot intensities. In a non-centrosymmetric crystal Friedel mates may then differ; with Check intensities, red rings mark the differences for this structure and reflection.' : 'Ring in red every equivalent that is not as strong as spot 1.'}><i aria-hidden />{lab}</button>
      ))}
    </>
  );
  const others = [0, 1, 2].filter((i) => i !== main);
  const setN = (d: number) => setLayerN((a) => { const b = [...a] as [number, number, number]; b[main] = Math.max(-3, Math.min(3, b[main] + d)); return b; });

  return (
    <SimShell
      band={band}
      noSide
      theme="dark"
      title="Symmetry"
      subtitle="Equivalent reflections on reciprocal-lattice layers"
      canvas={
        <div className="ly-stage">
          <div className="layer-view">
          <div className="ly-left">
            <div className="ly-layer">
              <button className="dbtn" onClick={() => setN(-1)} disabled={layerN[main] <= -3}>‹</button>
              <b className="mono">{layerName(main, layerN[main])}</b>
              <button className="dbtn" onClick={() => setN(1)} disabled={layerN[main] >= 3}>›</button>
              <div className="ly-toggles sb-tools">{bandTools}</div>
            </div>
            <div className="ly-mainwrap">
              {photo(main, true)}
            </div>
          </div>
      {n > 1 ? (
        <div className="sim-scrub build">
          <button className="dbtn play" onClick={() => { setStep(0); setPlaying(true); }} title="Restart">↺</button>
          <button className="dbtn play" onClick={() => { if (done) setStep(0); setPlaying(!playing || done); }} title={playing ? 'Pause' : 'Play'}>{playing ? '❚❚' : '▶'}</button>
          <button className="dbtn play" disabled={step === 0} onClick={() => { setPlaying(false); setStep(Math.max(0, step - 1)); }} title="Previous">‹</button>
          <button className="dbtn play" disabled={done} onClick={() => { setPlaying(false); setStep(Math.min(last, step + 1)); }} title="Next">›</button>
          <div className="scrub-main">
            <div className="steps">
              {ops.map((o, k) => (
                <button key={k} className={`stepdot ${k <= step ? 'on' : ''} ${k === step ? 'cur' : ''}`} style={k <= step ? { background: k === 0 ? COL.au : check && eq[k].bad ? COL.bad : gColor } : undefined}
                  title={k === 0 ? 'spot 1' : `${o.symbol}:  (h, k, l) → (${hklRule(o.W)})`} onClick={() => { setPlaying(false); setStep(k); }} />
              ))}
            </div>
          </div>
          <button className="dbtn" disabled={done} onClick={() => { setPlaying(false); setStep(last); }}>Show all</button>
        </div>
      ) : undefined}
          </div>
          <div className="ly-right">
            <div className="ly-thumbs">{others.map((li) => photo(li, false))}</div>
            <div className="ly-story">
              <span className="sb-step">{n > 1 ? <>Operation <b>{Math.min(step, last) + 1}</b> / {n}</> : 'Identity only'}</span>
              <p>{story}</p>
            </div>
          </div>
        </div>
      }
      info={
        <>
          <div className="info-title">Reading the photos</div>
          <div className="info-block kc-key">
            <span><i className="ly-sw" style={{ borderColor: COL.au }} />spot 1, the one you picked</span>
            <span><b className="mono" style={{ color: '#c4cad3', width: 18, textAlign: 'center' }}>hkl</b>label = the reflection's indices</span>
            <span><i className="ly-sw" style={{ borderColor: gColor }} />copy by a rotation</span>
            <span><i className="ly-sw dash" style={{ borderColor: gColor }} />copy by a mirror, inversion or rotoinversion</span>
            <span><i className="ly-ln" style={{ background: gColor }} />mirror line in this layer</span>
            {check && <span><i className="ly-sw" style={{ borderColor: COL.bad }} />not as strong as spot 1</span>}
            <span><i className="ly-dot" />systematic absence</span>
          </div>
          {n > 1 && (
            <div className="info-block">
              <div className="story-step">Where {obs(groupSym)} sends ({fmt(sel)}) · illustrative synthetic intensities</div>
              <ol className="oplist">
                {ops.map((o, k) => (
                  <li key={k} className={`${k <= step ? 'on' : ''} ${k === step ? 'cur' : ''}`} onClick={() => { setPlaying(false); setStep(k); }}>
                    <i className="sw" style={{ background: k > step ? '#2a2f37' : k === 0 ? COL.au : check && eq[k].bad ? COL.bad : gColor }} />
                    <span className="mono sym">{k === 0 ? 'spot 1' : obs(o.symbol)}</span>
                    <span className="mono xyz">{fmt(eq[k].h)}</span>
                    <span className="mono cnt">{check ? (eq[k].bad ? '≠' : '=') : `${Math.round((100 * eq[k].I) / Imax)}`}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
          <More className="info-block kx-try" label="Things to try">
            <p>Drag spot 1 onto a mirror line: two of its copies fall on top of it.</p>
            <p>Switch to <b style={{ color: COL.H }}>H</b> and check intensities: red rings appear when the Laue class is lower than the lattice.</p>
            <p>Step through the layers with ‹ ›: on a non-zero layer the copies made by an inversion leave the photo.</p>
          </More>
        </>
      }
      guide={
        <>
          <p>Each photo is one plane of the reciprocal lattice, like a precession photograph: hk0 holds all reflections with l = 0, and so on. Spot sizes and the 0–100 intensity values use an illustrative synthetic scattering model; equivalence orbits and systematic absences are exact.</p>
          <p>Pick a spot (spot 1). Every operation of the chosen group sends it to an equivalent reflection. Copies that stay in the photo are ringed; dashed rings come from operations that reverse handedness. The mirror lines and rotation points of the layer appear as their operations are used.</p>
          <p>Check intensities compares each equivalent with spot 1. With the Laue group they all match (apart from anomalous scattering); with the lattice group of a lower Laue class some do not, and are ringed in red.</p>
        </>
      }
    >
      {null}
    </SimShell>
  );
}
