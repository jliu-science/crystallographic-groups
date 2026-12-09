/**
 * Where the symmetry elements of a space group sit inside one conventional unit cell.
 *
 * For every operation (W, w) and every lattice translation t, the operation (W, w + t) is split, as in
 * ITA Vol. A §1.2, into an intrinsic (screw / glide) part g and a location part:
 *   proper rotation of order n:  g = (1/n) Σ_k W^k (w+t),   axis = { x : (I − W) x = (w+t) − g }
 *   reflection (tr W = 1):       g = ½ (I + W)(w+t),        plane = { x : (I − W) x = (w+t) − g }
 *   rotoinversion / inversion:   g = 0,                      fixed point x0 : (I − W) x0 = w+t
 * Elements are clipped to the cell [0,1]³ and merged by geometry, so one line carries its highest symbol
 * (a 4₂ axis also carries a 2, a 4̄ axis carries a 2, 4/m carries both 4 and 4̄ and shows 4).
 * Screw subscripts are counted in the shortest lattice vector along the axis, centring included.
 */
import type { Matrix3x3, SeitzOp, Vec3 } from '../crystallography/types.ts';

export type ElKind = 'rotation' | 'screw' | 'rotoinversion' | 'inversion' | 'mirror' | 'glide';

/** one representative operation of the element, with everything needed to animate it */
export interface ElOp {
  W: Matrix3x3;
  v: Vec3; // w + t, fractional
  g: Vec3; // intrinsic translation, fractional
  x0: Vec3; // a point of the element (fixed point of x → Wx + v − g)
}

interface ElBase { key: string; cls: string; kind: ElKind; symbol: string; op: ElOp }
export interface AxisEl extends ElBase { type: 'axis'; kind: 'rotation' | 'screw' | 'rotoinversion'; n: number; dir: Vec3; ends: [Vec3, Vec3]; dots: Vec3[] }
export interface PlaneEl extends ElBase { type: 'plane'; kind: 'mirror' | 'glide'; hkl: Vec3; poly: Vec3[]; at: string }
export interface PointEl extends ElBase { type: 'point'; kind: 'inversion'; at: Vec3 }
export type SymEl = AxisEl | PlaneEl | PointEl;

export interface ElClass { cls: string; kind: ElKind; symbol: string; n: number; count: number; items: SymEl[] }

const SUB = ['₀', '₁', '₂', '₃', '₄', '₅'];
const BAR = '\u0304';
const EPS = 1e-6;

const det3 = (W: Matrix3x3) =>
  W[0][0] * (W[1][1] * W[2][2] - W[1][2] * W[2][1]) - W[0][1] * (W[1][0] * W[2][2] - W[1][2] * W[2][0]) + W[0][2] * (W[1][0] * W[2][1] - W[1][1] * W[2][0]);
const tr3 = (W: Matrix3x3) => W[0][0] + W[1][1] + W[2][2];
const mv = (W: Matrix3x3, v: Vec3): Vec3 => [0, 1, 2].map((i) => W[i][0] * v[0] + W[i][1] * v[1] + W[i][2] * v[2]) as Vec3;
const mm = (A: Matrix3x3, B: Matrix3x3): Matrix3x3 =>
  [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j])) as Matrix3x3;
const I3: Matrix3x3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scl = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const r4 = (x: number) => (Math.abs(x) < 5e-5 ? '0' : x.toFixed(4));
const isInt = (x: number) => Math.abs(x - Math.round(x)) < 1e-6;

/** integer direction u with W u = s u (|components| ≤ 3), gcd-normalised, first non-zero component positive */
function invariant(W: Matrix3x3, s: 1 | -1): Vec3 | null {
  let best: Vec3 | null = null, bn = Infinity;
  for (let u = -3; u <= 3; u++) for (let v = -3; v <= 3; v++) for (let w = -3; w <= 3; w++) {
    if (!u && !v && !w) continue;
    const r = mv(W, [u, v, w]);
    if (r[0] === s * u && r[1] === s * v && r[2] === s * w) {
      const n = u * u + v * v + w * w;
      if (n < bn) { bn = n; best = [u, v, w]; }
    }
  }
  if (!best) return null;
  const first = best.find((x) => x !== 0)!;
  return first < 0 ? (best.map((x) => -x || 0) as Vec3) : best;
}

/** sign of the rotation of W about u (+1 anticlockwise seen from the tip of u) */
function rotSense(W: Matrix3x3, u: Vec3): number {
  for (const v of [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec3[]) {
    const wv = mv(W, v);
    const d = u[0] * (v[1] * wv[2] - v[2] * wv[1]) - u[1] * (v[0] * wv[2] - v[2] * wv[0]) + u[2] * (v[0] * wv[1] - v[1] * wv[0]);
    if (Math.abs(d) > 1e-9) return Math.sign(d);
  }
  return 1;
}

/** a particular solution of A x = r (free variables 0), or null if inconsistent */
function solve(A: Matrix3x3, r: Vec3): Vec3 | null {
  const M = A.map((row, i) => [...row, r[i]]);
  const piv: number[] = [];
  let row = 0;
  for (let col = 0; col < 3 && row < 3; col++) {
    let b = row;
    for (let i = row + 1; i < 3; i++) if (Math.abs(M[i][col]) > Math.abs(M[b][col])) b = i;
    if (Math.abs(M[b][col]) < 1e-9) continue;
    [M[row], M[b]] = [M[b], M[row]];
    for (let i = 0; i < 3; i++) if (i !== row) {
      const f = M[i][col] / M[row][col];
      for (let j = col; j < 4; j++) M[i][j] -= f * M[row][j];
    }
    piv.push(col);
    row++;
  }
  for (let i = row; i < 3; i++) if (Math.abs(M[i][3]) > 1e-7) return null;
  const x: Vec3 = [0, 0, 0];
  piv.forEach((c, i) => { x[c] = M[i][3] / M[i][c]; });
  return x;
}

const snap = (x: number) => (Math.abs(x) < 1e-5 ? 0 : Math.abs(x - 1) < 1e-5 ? 1 : x);
const inCell = (x: Vec3) => x.every((c) => c > -EPS && c < 1 + EPS);

function clipLine(x0: Vec3, u: Vec3): [Vec3, Vec3] | null {
  let lo = -Infinity, hi = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(u[i]) < 1e-12) { if (x0[i] < -EPS || x0[i] > 1 + EPS) return null; continue; }
    let s1 = (-EPS - x0[i]) / u[i], s2 = (1 + EPS - x0[i]) / u[i];
    if (s1 > s2) [s1, s2] = [s2, s1];
    lo = Math.max(lo, s1); hi = Math.min(hi, s2);
  }
  if (hi - lo < 1e-5) return null;
  const a = add(x0, scl(u, lo)).map(snap) as Vec3, b = add(x0, scl(u, hi)).map(snap) as Vec3;
  return a.join() < b.join() ? [a, b] : [b, a];
}

/** polygon of the plane n·x = d inside the unit cube, ordered around its centroid */
function clipPlane(n: Vec3, d: number): Vec3[] | null {
  const pts: Vec3[] = [];
  const push = (p: Vec3) => { if (!pts.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < 1e-6)) pts.push(p.map(snap) as Vec3); };
  for (let ax = 0; ax < 3; ax++) {
    const [o1, o2] = [0, 1, 2].filter((k) => k !== ax);
    for (const s of [0, 1]) for (const t of [0, 1]) {
      const p: Vec3 = [0, 0, 0];
      p[o1] = s; p[o2] = t;
      const rest = d - n[o1] * s - n[o2] * t;
      if (Math.abs(n[ax]) < 1e-12) { if (Math.abs(rest) < 1e-9) { push([...p] as Vec3); p[ax] = 1; push(p); } continue; }
      const x = rest / n[ax];
      if (x > -EPS && x < 1 + EPS) { p[ax] = x; push(p); }
    }
  }
  if (pts.length < 3) return null;
  const c = scl(pts.reduce(add, [0, 0, 0] as Vec3), 1 / pts.length);
  // in-plane frame
  const e1 = sub(pts[0], c);
  const e2: Vec3 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
  return pts.sort((p, q) => {
    const a = sub(p, c), b = sub(q, c);
    return Math.atan2(a[0] * e2[0] + a[1] * e2[1] + a[2] * e2[2], a[0] * e1[0] + a[1] * e1[1] + a[2] * e1[2]) - Math.atan2(b[0] * e2[0] + b[1] * e2[1] + b[2] * e2[2], b[0] * e1[0] + b[1] * e1[1] + b[2] * e1[2]);
  });
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
function intNorm(v: Vec3): Vec3 {
  const g = v.reduce((a, b) => gcd(a, Math.round(b)), 0) || 1;
  let r = v.map((x) => Math.round(x) / g) as Vec3;
  const f = r.find((x) => x !== 0) ?? 1;
  if (f < 0) r = r.map((x) => -x || 0) as Vec3;
  return r;
}
export function frac(x: number): string {
  const n = Math.round(x * 24);
  if (n === 0) return '0';
  const g = gcd(n, 24);
  return 24 / g === 1 ? `${n / g}` : `${n / g}/${24 / g}`;
}

type ToCart = (f: Vec3) => Vec3;

/** All symmetry elements of the group that meet the conventional cell. */
export function symmetryElementsInCell(ops: SeitzOp[], toCart: ToCart, hexAxes = false): SymEl[] {
  const cent: Vec3[] = [[0, 0, 0]];
  for (const o of ops) if (o.kind === 'translation') cent.push(o.w24.map((x) => x / 24) as Vec3);
  const isLattice = (v: Vec3) => cent.some((c) => v.every((x, i) => isInt(x - c[i])));
  const clen = (v: Vec3) => { const c = toCart(v); return Math.hypot(c[0], c[1], c[2]); };

  type LineAcc = { dir: Vec3; ends: [Vec3, Vec3]; prop?: { n: number; p: number; op: ElOp }; bar?: { n: number; op: ElOp }; dots: Vec3[] };
  const lines = new Map<string, LineAcc>();
  const planes = new Map<string, { hkl: Vec3; poly: Vec3[]; n: Vec3; d: number; syms: Map<string, ElOp> }>();
  const points = new Map<string, PointEl>();
  const seenGlide = new Set<string>();
  const invCache = new Map<string, Vec3 | null>();
  const inv = (W: Matrix3x3, s: 1 | -1) => {
    const k = W.flat().join(',') + s;
    if (!invCache.has(k)) invCache.set(k, invariant(W, s));
    return invCache.get(k)!;
  };
  const lineKey = (e: [Vec3, Vec3]) => e.map((p) => p.map(r4).join(',')).join('|');
  const lineAt = (x0: Vec3, u: Vec3) => {
    const ends = clipLine(x0, u);
    if (!ends) return null;
    const k = lineKey(ends);
    let L = lines.get(k);
    if (!L) { L = { dir: u, ends, dots: [] }; lines.set(k, L); }
    return L;
  };

  const R = 2;
  for (const o of ops) {
    const W = o.W, d = det3(W), t = tr3(W);
    if (d > 0 && t === 3) continue; // identity, centring
    const w = o.w24.map((x) => x / 24) as Vec3;
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) {
      const v = add(w, [i, j, k]);
      const ImW = [0, 1, 2].map((r) => [0, 1, 2].map((c) => (r === c ? 1 : 0) - W[r][c])) as Matrix3x3;
      if (d > 0) {
        const n = t === -1 ? 2 : t === 0 ? 3 : t === 1 ? 4 : 6;
        const u = inv(W, 1);
        if (!u) continue;
        if (n > 2 && rotSense(W, u) < 0) continue; // the positive-sense operation names the axis
        let Wk = I3, s: Vec3 = [0, 0, 0];
        for (let q = 0; q < n; q++) { s = add(s, mv(Wk, v)); Wk = mm(Wk, W); }
        const g = scl(s, 1 / n);
        const x0 = solve(ImW, sub(v, g));
        if (!x0) continue;
        const L = lineAt(x0, u);
        if (!L) continue;
        // pitch in units of the shortest lattice vector along u
        let T: Vec3 = u;
        for (const dv of [12, 6, 4, 3, 2]) { const c = scl(u, 1 / dv); if (isLattice(c)) { T = c; break; } }
        const ii = [0, 1, 2].find((q) => Math.abs(T[q]) > 1e-9)!;
        const lam = g[ii] / T[ii];
        let f = lam - Math.floor(lam + 1e-9);
        if (f > 1 - 1e-9) f = 0;
        const p = Math.round(f * n) % n;
        // canonical intrinsic part for the animation: g = (p/n)·T, in [0, T); v moves by the same lattice vector
        const gc = scl(T, p / n);
        if (!L.prop || n > L.prop.n) L.prop = { n, p, op: { W, v: add(v, sub(gc, g)), g: gc, x0 } };
      } else if (t === -3) {
        const at = scl(v, 0.5).map(snap) as Vec3;
        if (!inCell(at)) continue;
        const key = 'i' + at.map(r4).join(',');
        if (!points.has(key)) points.set(key, { type: 'point', kind: 'inversion', key, cls: 'inversion', symbol: '1' + BAR, at, op: { W, v, g: [0, 0, 0], x0: at } });
      } else if (t === 1) {
        const g = scl(add(v, mv(W, v)), 0.5);
        const r = sub(v, g);
        // plane: the one independent row of (I − W)
        let bi = 0, bn = -1;
        for (let q = 0; q < 3; q++) { const nn = ImW[q][0] ** 2 + ImW[q][1] ** 2 + ImW[q][2] ** 2; if (nn > bn) { bn = nn; bi = q; } }
        let nrm = [...ImW[bi]] as Vec3, dd = r[bi];
        const hkl = intNorm(nrm);
        const sc = hkl.find((x) => x !== 0)! / nrm[[0, 1, 2].find((q) => hkl[q] !== 0)!];
        nrm = hkl; dd *= sc;
        const poly = clipPlane(nrm, dd);
        if (!poly) continue;
        const key = 'p' + hkl.join(',') + '@' + r4(dd);
        let P = planes.get(key);
        if (!P) { P = { hkl, poly, n: nrm, d: dd, syms: new Map() }; planes.set(key, P); }
        const gk = key + '|' + g.map((x) => r4(x - Math.floor(x + 1e-9))).join(',');
        if (seenGlide.has(gk)) continue;
        seenGlide.add(gk);
        const sym = glideSymbol(g, W, cent, toCart, hexAxes);
        // the reduced glide vector differs from g by an in-plane lattice vector: shift v by the same vector
        if (!P.syms.has(sym.s)) P.syms.set(sym.s, { W, v: sub(v, sub(g, sym.g)), g: sym.g, x0: solve(ImW, r) ?? poly[0] });
      } else {
        const nb = t === 0 ? 3 : t === -1 ? 4 : 6; // 3̄, 4̄, 6̄
        const u = inv(W, -1);
        if (!u) continue;
        const x0 = solve(ImW, v);
        if (!x0 || !inCell(x0)) continue;
        const L = lineAt(x0, u);
        if (!L) continue;
        const xs = x0.map(snap) as Vec3;
        if (!L.dots.some((q) => Math.hypot(q[0] - xs[0], q[1] - xs[1], q[2] - xs[2]) < 1e-6)) L.dots.push(xs);
        if (!L.bar || nb > L.bar.n) L.bar = { n: nb, op: { W, v, g: [0, 0, 0], x0 } };
      }
    }
  }

  const out: SymEl[] = [];
  for (const [key, L] of lines) {
    const pn = L.prop?.n ?? 1, bn = L.bar?.n ?? 0;
    const useBar = !!L.bar && (bn > pn || (bn === pn && bn === 3));
    if (useBar) {
      const sym = `${bn}${BAR}`;
      out.push({ type: 'axis', kind: 'rotoinversion', key, cls: sym, symbol: sym, n: bn, dir: L.dir, ends: L.ends, dots: L.dots, op: L.bar!.op });
    } else if (L.prop) {
      const { n, p, op } = L.prop;
      const sym = p ? `${n}${SUB[p]}` : `${n}`;
      // the line keeps the inversion points of any rotoinversion lying on it (6₃/m: 3̄ and 6̄ points on the 6₃ axis)
      out.push({ type: 'axis', kind: p ? 'screw' : 'rotation', key, cls: sym, symbol: sym, n, dir: L.dir, ends: L.ends, dots: L.dots, op });
    }
  }
  for (const [key, P] of planes) {
    const syms = [...P.syms.keys()];
    const s = syms.includes('m') ? 'm' : syms.includes('e') || syms.filter((x) => 'abc'.includes(x)).length > 1 ? 'e' : syms[0];
    const op = P.syms.get(P.syms.has(s) ? s : syms.find((x) => 'abc'.includes(x))!)!;
    const nz = P.hkl.filter((x) => x !== 0).length;
    const at = nz === 1 ? `${'xyz'[P.hkl.findIndex((x) => x !== 0)]} = ${frac(P.d / P.hkl.find((x) => x !== 0)!)}` : '';
    out.push({ type: 'plane', kind: s === 'm' ? 'mirror' : 'glide', key, cls: s, symbol: s, hkl: P.hkl, poly: P.poly, at, op });
  }
  for (const p of points.values()) out.push(p);
  return out;
}

/**
 * Glide symbol of a plane. The glide vector is only defined modulo the lattice vectors lying in the plane, so every
 * representative is tried and the conventional name wins (m, then a/b/c, then n, then d); only if none fits is the
 * plane a general glide g, shown with its shortest glide vector. n and d are defined on orthogonal-type meshes,
 * so on hexagonal axes only a, b, c and g are used, as in ITA.
 */
function glideSymbol(g: Vec3, W: Matrix3x3, cent: Vec3[], toCart: ToCart, hexAxes: boolean): { s: string; g: Vec3 } {
  const rank = (r: Vec3): number => {
    const nz = [0, 1, 2].filter((q) => Math.abs(r[q]) > 1e-9);
    if (!nz.length) return 0;
    const abs = nz.map((q) => Math.abs(r[q]));
    if (nz.length === 1 && Math.abs(abs[0] - 0.5) < 1e-6) return 1;
    if (hexAxes) return 4;
    if (abs.every((x) => Math.abs(x - 0.5) < 1e-6)) return 2;
    if (abs.every((x) => Math.abs(x - 0.25) < 1e-6)) return 3;
    return 4;
  };
  let best = g, br = Infinity, bl = Infinity;
  const axial = new Set<string>(); // two different axial glides in one plane make it an e plane (ITA, de Wolff et al. 1992)
  // fold g into [0,1) by the in-plane part of the integer lattice first, then search nearby representatives
  for (const c of cent) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
    const L: Vec3 = [c[0] + i, c[1] + j, c[2] + k];
    const wl = mv(W, L);
    if (wl.some((x, q) => Math.abs(x - L[q]) > 1e-9)) continue; // not in the plane
    const r = sub(g, L).map((x) => (Math.abs(x) < 1e-9 ? 0 : x)) as Vec3;
    const cr = toCart(r);
    const l = cr[0] ** 2 + cr[1] ** 2 + cr[2] ** 2;
    const rk = rank(r);
    if (rk === 1) axial.add('abc'[[0, 1, 2].find((q) => r[q] !== 0)!]);
    if (rk < br || (rk === br && l < bl - 1e-9)) { br = rk; bl = l; best = r; }
  }
  if (br === 0) return { s: 'm', g: [0, 0, 0] };
  if (br === 1 && axial.size > 1) return { s: 'e', g: best };
  if (br === 1) return { s: 'abc'[[0, 1, 2].find((q) => best[q] !== 0)!], g: best };
  return { s: br === 2 ? 'n' : br === 3 ? 'd' : 'g', g: best };
}

const KIND_ORDER: ElKind[] = ['rotation', 'screw', 'rotoinversion', 'inversion', 'mirror', 'glide'];
/** elements grouped by symbol, in the order a tour visits them */
export function classesOf(els: SymEl[]): ElClass[] {
  const m = new Map<string, ElClass>();
  for (const e of els) {
    const k = `${e.kind}:${e.cls}`;
    let c = m.get(k);
    if (!c) { c = { cls: k, kind: e.kind, symbol: e.symbol, n: e.type === 'axis' ? e.n : 0, count: 0, items: [] }; m.set(k, c); }
    c.count++;
    c.items.push(e);
  }
  return [...m.values()].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind) || a.n - b.n || a.symbol.localeCompare(b.symbol));
}
