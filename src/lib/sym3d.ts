import * as THREE from 'three';
import type { CellBasis } from '../crystallography/symmetryEngine.ts';
import type { Matrix3x3, Vec3 } from '../crystallography/types.ts';

const det3 = (W: Matrix3x3) =>
  W[0][0] * (W[1][1] * W[2][2] - W[1][2] * W[2][1]) -
  W[0][1] * (W[1][0] * W[2][2] - W[1][2] * W[2][0]) +
  W[0][2] * (W[1][0] * W[2][1] - W[1][1] * W[2][0]);
const tr3 = (W: Matrix3x3) => W[0][0] + W[1][1] + W[2][2];

function invariant(W: Matrix3x3, sign: 1 | -1): Vec3 | null {
  for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) for (let w = -2; w <= 2; w++) {
    if (!u && !v && !w) continue;
    const x = W[0][0] * u + W[0][1] * v + W[0][2] * w;
    const y = W[1][0] * u + W[1][1] * v + W[1][2] * w;
    const z = W[2][0] * u + W[2][1] * v + W[2][2] * w;
    if (x === sign * u && y === sign * v && z === sign * w) return [u, v, w];
  }
  return null;
}

export interface SymElement {
  kind: 'axis' | 'mirror' | 'inversion';
  dir: THREE.Vector3; // unit, cartesian (axis direction or mirror normal)
  label: string;
}

/** Rotation axes, mirror planes and inversion centre of a point group given as matrices on direct-space fractional coordinates. */
export function symmetryElements(mats: Matrix3x3[], basis: CellBasis): SymElement[] {
  const axes = new Map<string, { dir: THREE.Vector3; n: number; bar: number }>();
  const mirrors = new Map<string, THREE.Vector3>();
  let inv = false;
  const keyOf = (d: THREE.Vector3) => {
    const s = d.x < -1e-6 || (Math.abs(d.x) < 1e-6 && (d.y < -1e-6 || (Math.abs(d.y) < 1e-6 && d.z < 0))) ? -1 : 1;
    return `${(s * d.x).toFixed(3)},${(s * d.y).toFixed(3)},${(s * d.z).toFixed(3)}`;
  };
  const cart = (v: Vec3) => {
    const c = basis.fracToCart(v);
    return new THREE.Vector3(c[0], c[1], c[2]).normalize();
  };
  for (const W of mats) {
    const d = det3(W);
    const t = tr3(W);
    if (d > 0) {
      if (t === 3) continue;
      const n = t === -1 ? 2 : t === 0 ? 3 : t === 1 ? 4 : 6;
      const v = invariant(W, 1);
      if (!v) continue;
      const dir = cart(v);
      const k = keyOf(dir);
      const cur = axes.get(k);
      if (!cur) axes.set(k, { dir, n, bar: 0 });
      else cur.n = Math.max(cur.n, n);
    } else {
      if (t === -3) { inv = true; continue; }
      const neg = W.map((r) => r.map((x) => -x)) as Matrix3x3;
      const v = invariant(neg, 1);
      if (!v) continue;
      const dir = cart(v);
      const k = keyOf(dir);
      if (t === 1) mirrors.set(k, dir);
      else {
        const n = t === 0 ? 3 : t === -1 ? 4 : 6; // 3̄, 4̄, 6̄
        const cur = axes.get(k);
        if (!cur) axes.set(k, { dir, n: 1, bar: n });
        else cur.bar = Math.max(cur.bar, n);
      }
    }
  }
  const out: SymElement[] = [];
  for (const a of axes.values()) {
    let label = `${a.n}`;
    if (a.bar > a.n) label = `${a.bar}̅`;
    out.push({ kind: 'axis', dir: a.dir, label });
  }
  for (const m of mirrors.values()) out.push({ kind: 'mirror', dir: m, label: 'm' });
  if (inv) out.push({ kind: 'inversion', dir: new THREE.Vector3(), label: '1̄' });
  return out;
}

/** Linear map hkl -> reciprocal cartesian, and its inverse. */
export function recipMaps(basis: CellBasis) {
  const a = basis.hklToRecipCart([1, 0, 0]);
  const b = basis.hklToRecipCart([0, 1, 0]);
  const c = basis.hklToRecipCart([0, 0, 1]);
  const B = new THREE.Matrix3().set(a[0], b[0], c[0], a[1], b[1], c[1], a[2], b[2], c[2]);
  const Binv = B.clone().invert();
  return { B, Binv };
}

/**
 * For every direction on the sphere, find which group element brings it closest to a
 * reference direction. Directions sharing an element form one asymmetric unit image.
 * Returns per-vertex element index and determinant.
 */
export function domainIndex(mats: Matrix3x3[], basis: CellBasis, dirs: Float32Array, ref: THREE.Vector3) {
  const { B, Binv } = recipMaps(basis);
  // reciprocal action: h' = W^T h ; in cartesian: B W^T B^-1
  const ops = mats.map((W) => {
    const Wt = new THREE.Matrix3().set(W[0][0], W[1][0], W[2][0], W[0][1], W[1][1], W[2][1], W[0][2], W[1][2], W[2][2]);
    return { M: B.clone().multiply(Wt).multiply(Binv), det: det3(W) };
  });
  const n = dirs.length / 3;
  const idx = new Int16Array(n);
  const v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    let best = -2;
    let bi = 0;
    for (let k = 0; k < ops.length; k++) {
      v.set(dirs[3 * i], dirs[3 * i + 1], dirs[3 * i + 2]).applyMatrix3(ops[k].M).normalize();
      const d = v.dot(ref);
      if (d > best + 1e-9) { best = d; bi = k; }
    }
    idx[i] = bi;
  }
  return { idx, dets: ops.map((o) => o.det) };
}

// ---------------------------------------------------------------------------
// Operations of a point group, prepared for the build-up animation.

export interface CartOp {
  W: Matrix3x3;
  M: THREE.Matrix3; // reciprocal action h -> W^T h, cartesian
  Minv: THREE.Matrix3;
  det: number;
  tr: number;
  q: THREE.Quaternion; // rotation part (M or -M)
  axis: THREE.Vector3 | null; // cartesian axis / mirror normal
  symbol: string; // ITA-style, e.g. 2 [010], m ⊥ [001], 4̅⁺ [001]
  xyz: string; // e.g. −x, y, −z
}

const isId = (W: Matrix3x3) => W.every((r, i) => r.every((x, j) => x === (i === j ? 1 : 0)));
function normInt(v: Vec3): Vec3 {
  const g = v.map(Math.abs).filter((x) => x).reduce((a, b) => { while (b) [a, b] = [b, a % b]; return a; }, 0) || 1;
  let r = v.map((x) => x / g) as Vec3;
  const first = r.find((x) => x !== 0) ?? 1;
  if (first < 0) r = r.map((x) => -x || 0) as Vec3;
  return r;
}
function sense(W: Matrix3x3, u: Vec3): string {
  const cands: Vec3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (const v of cands) {
    const wv: Vec3 = [0, 1, 2].map((i) => W[i][0] * v[0] + W[i][1] * v[1] + W[i][2] * v[2]) as Vec3;
    const d = u[0] * (v[1] * wv[2] - v[2] * wv[1]) - u[1] * (v[0] * wv[2] - v[2] * wv[0]) + u[2] * (v[0] * wv[1] - v[1] * wv[0]);
    if (Math.abs(d) > 1e-9) return d > 0 ? '⁺' : '⁻';
  }
  return '';
}
const dirStr = (v: Vec3) => `[${v.map((x) => (x < 0 ? `${-x}̅` : `${x}`)).join('')}]`;
function xyzStr(W: Matrix3x3) {
  return W.map((row) => {
    let s = '';
    row.forEach((c, j) => {
      if (!c) return;
      s += (c < 0 ? '−' : s ? '+' : '') + (Math.abs(c) === 1 ? '' : Math.abs(c)) + 'xyz'[j];
    });
    return s || '0';
  }).join(', ');
}

export function opSymbol(W: Matrix3x3): string {
  const d = det3(W);
  const t = tr3(W);
  if (d > 0) {
    const N = t === 3 ? 1 : t === -1 ? 2 : t === 0 ? 3 : t === 1 ? 4 : 6;
    if (N === 1) return '1';
    const u = invariant(W, 1);
    if (!u) return `${N}`;
    const n = normInt(u);
    return `${N}${N > 2 ? sense(W, n) : ''} ${dirStr(n)}`;
  }
  const neg = W.map((r) => r.map((x) => -x)) as Matrix3x3;
  const N = t === -3 ? 1 : t === 1 ? 2 : t === 0 ? 3 : t === -1 ? 4 : 6;
  if (N === 1) return '1̅';
  const u = invariant(neg, 1);
  const n = u ? normInt(u) : null;
  if (N === 2) return n ? `m ⊥ ${dirStr(n)}` : 'm';
  return n ? `${N}̅${sense(neg, n)} ${dirStr(n)}` : `${N}̅`;
}

/** Cartesian reciprocal-space operations, identity first. */
export function cartOps(mats: Matrix3x3[], basis: CellBasis): CartOp[] {
  const { B, Binv } = recipMaps(basis);
  const sorted = [...mats].sort((a, b) => Number(isId(b)) - Number(isId(a)));
  return sorted.map((W) => {
    const Wt = new THREE.Matrix3().set(W[0][0], W[1][0], W[2][0], W[0][1], W[1][1], W[2][1], W[0][2], W[1][2], W[2][2]);
    const M = B.clone().multiply(Wt).multiply(Binv);
    const det = det3(W);
    const R = det > 0 ? M.clone() : M.clone().multiplyScalar(-1);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().setFromMatrix3(R));
    let axis: THREE.Vector3 | null = null;
    const s = Math.hypot(q.x, q.y, q.z);
    if (s > 1e-6) axis = new THREE.Vector3(q.x, q.y, q.z).divideScalar(s);
    return { W, M, Minv: M.clone().invert(), det, tr: tr3(W), q, axis, symbol: opSymbol(W), xyz: xyzStr(W) };
  });
}

/** Index of the operation whose copy of the asymmetric unit contains direction v. */
export function domainOf(ops: CartOp[], v: THREE.Vector3, ref: THREE.Vector3, tmp = new THREE.Vector3()) {
  let best = -2;
  let bi = 0;
  for (let k = 0; k < ops.length; k++) {
    tmp.copy(v).applyMatrix3(ops[k].Minv).normalize();
    const d = tmp.dot(ref);
    if (d > best + 1e-7) { best = d; bi = k; }
  }
  return bi;
}
