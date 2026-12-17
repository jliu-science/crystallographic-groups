import { BRAVAIS_LATTICES, HOLOHEDRIES, LAUE_GROUPS, POINT_GROUPS } from './iucrHierarchy.ts';
import type {
  CenteringSymbol,
  HolohedrySymbol,
  LaueSymbol,
  Matrix3x3,
  OperationKind,
  SpaceGroupEntry,
  SeitzOp,
  Vec3,
} from './types.ts';

const MOD = 24;

export function mod24(n: number): number {
  return ((Math.round(n) % MOD) + MOD) % MOD;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

export function formatFraction24(n24: number): string {
  const m = mod24(n24);
  if (m === 0) return '';
  const g = gcd(m, 24);
  return `${m / g}/${24 / g}`;
}

export function matMul(A: Matrix3x3, B: Matrix3x3): Matrix3x3 {
  const out: Matrix3x3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      out[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
  }
  return out;
}

export function matVec(W: Matrix3x3, v: Vec3): Vec3 {
  return [
    W[0][0] * v[0] + W[0][1] * v[1] + W[0][2] * v[2],
    W[1][0] * v[0] + W[1][1] * v[1] + W[1][2] * v[2],
    W[2][0] * v[0] + W[2][1] * v[1] + W[2][2] * v[2],
  ];
}

export function matTransposeVec(W: Matrix3x3, h: Vec3): Vec3 {
  return [
    W[0][0] * h[0] + W[1][0] * h[1] + W[2][0] * h[2],
    W[0][1] * h[0] + W[1][1] * h[1] + W[2][1] * h[2],
    W[0][2] * h[0] + W[1][2] * h[1] + W[2][2] * h[2],
  ];
}

export function matScale(W: Matrix3x3, s: number): Matrix3x3 {
  return [
    [W[0][0] * s, W[0][1] * s, W[0][2] * s],
    [W[1][0] * s, W[1][1] * s, W[1][2] * s],
    [W[2][0] * s, W[2][1] * s, W[2][2] * s],
  ];
}

export function matDet(W: Matrix3x3): 1 | -1 {
  const d =
    W[0][0] * (W[1][1] * W[2][2] - W[1][2] * W[2][1]) -
    W[0][1] * (W[1][0] * W[2][2] - W[1][2] * W[2][0]) +
    W[0][2] * (W[1][0] * W[2][1] - W[1][1] * W[2][0]);
  return d >= 0 ? 1 : -1;
}

export function matTrace(W: Matrix3x3): number {
  return W[0][0] + W[1][1] + W[2][2];
}

export function matKey(W: Matrix3x3): string {
  return `${W[0][0]},${W[0][1]},${W[0][2]};${W[1][0]},${W[1][1]},${W[1][2]};${W[2][0]},${W[2][1]},${W[2][2]}`;
}

export function seitzKey(W: Matrix3x3, w24: Vec3): string {
  return `${matKey(W)}|${mod24(w24[0])},${mod24(w24[1])},${mod24(w24[2])}`;
}

export function formatXyz(W: Matrix3x3, w24: Vec3): string {
  const vars = ['x', 'y', 'z'];
  const parts: string[] = [];
  for (let i = 0; i < 3; i++) {
    let expr = '';
    for (let j = 0; j < 3; j++) {
      const c = W[i][j];
      if (c === 0) continue;
      if (c === 1) {
        expr += expr ? `+${vars[j]}` : vars[j];
      } else if (c === -1) {
        expr += `-${vars[j]}`;
      } else if (c > 0) {
        expr += expr ? `+${c}${vars[j]}` : `${c}${vars[j]}`;
      } else {
        expr += `${c}${vars[j]}`;
      }
    }
    const frac = formatFraction24(w24[i]);
    if (frac) {
      expr = expr ? `${expr}+${frac}` : frac;
    }
    if (!expr) expr = '0';
    parts.push(expr);
  }
  return parts.join(', ');
}

const I3: Matrix3x3 = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

const INV3: Matrix3x3 = [
  [-1, 0, 0],
  [0, -1, 0],
  [0, 0, -1],
];

function properRotationMatrix(order: number, axis: string): Matrix3x3 {
  if (order === 1) return I3;
  if (order === 2) {
    switch (axis) {
      case 'x':
        return [
          [1, 0, 0],
          [0, -1, 0],
          [0, 0, -1],
        ];
      case 'y':
        return [
          [-1, 0, 0],
          [0, 1, 0],
          [0, 0, -1],
        ];
      case 'z':
        return [
          [-1, 0, 0],
          [0, -1, 0],
          [0, 0, 1],
        ];
      case "'":
        return [
          [0, -1, 0],
          [-1, 0, 0],
          [0, 0, -1],
        ];
      case '"':
        return [
          [0, 1, 0],
          [1, 0, 0],
          [0, 0, -1],
        ];
      default:
        throw new Error(`Unsupported 2-fold axis '${axis}'`);
    }
  }
  if (order === 3) {
    if (axis === '*') {
      return [
        [0, 0, 1],
        [1, 0, 0],
        [0, 1, 0],
      ];
    }
    if (axis === 'z') {
      return [
        [0, -1, 0],
        [1, -1, 0],
        [0, 0, 1],
      ];
    }
    throw new Error(`Unsupported 3-fold axis '${axis}'`);
  }
  if (order === 4) {
    switch (axis) {
      case 'x':
        return [
          [1, 0, 0],
          [0, 0, -1],
          [0, 1, 0],
        ];
      case 'y':
        return [
          [0, 0, 1],
          [0, 1, 0],
          [-1, 0, 0],
        ];
      case 'z':
        return [
          [0, -1, 0],
          [1, 0, 0],
          [0, 0, 1],
        ];
      default:
        throw new Error(`Unsupported 4-fold axis '${axis}'`);
    }
  }
  if (order === 6 && axis === 'z') {
    return [
      [1, -1, 0],
      [1, 0, 0],
      [0, 0, 1],
    ];
  }
  throw new Error(`Unsupported rotation ${order} along '${axis}'`);
}

const TRANSLATION_SUBSCRIPTS_24: Record<string, Vec3> = {
  a: [12, 0, 0],
  b: [0, 12, 0],
  c: [0, 0, 12],
  n: [12, 12, 12],
  u: [6, 0, 0],
  v: [0, 6, 0],
  w: [0, 0, 6],
  d: [6, 6, 6],
};

function centeringTranslations24(centering: CenteringSymbol): Vec3[] {
  switch (centering) {
    case 'P':
      return [[0, 0, 0]];
    case 'A':
      return [
        [0, 0, 0],
        [0, 12, 12],
      ];
    case 'B':
      return [
        [0, 0, 0],
        [12, 0, 12],
      ];
    case 'C':
      return [
        [0, 0, 0],
        [12, 12, 0],
      ];
    case 'I':
      return [
        [0, 0, 0],
        [12, 12, 12],
      ];
    case 'R':
      return [
        [0, 0, 0],
        [16, 8, 8],
        [8, 16, 16],
      ];
    case 'F':
      return [
        [0, 0, 0],
        [0, 12, 12],
        [12, 0, 12],
        [12, 12, 0],
      ];
  }
}

function normalizeIntVec(v: Vec3): Vec3 {
  const nz = v.filter((x) => x !== 0);
  const g = nz.length ? nz.reduce((a, b) => gcd(a, b)) : 1;
  let res: Vec3 = [v[0] / g + 0, v[1] / g + 0, v[2] / g + 0];
  // Canonical sign: first non-zero entry positive
  for (let i = 0; i < 3; i++) {
    if (res[i] !== 0) {
      if (res[i] < 0) res = [-res[0], -res[1], -res[2]];
      break;
    }
  }
  return res;
}

function findInvariantVector(M: Matrix3x3, targetEigenvalue: 1 | -1): Vec3 | undefined {
  // Search small integer lattice directions [u,v,w] in [-2..2]^3 \ {0}
  for (let u = -2; u <= 2; u++) {
    for (let v = -2; v <= 2; v++) {
      for (let w = -2; w <= 2; w++) {
        if (u === 0 && v === 0 && w === 0) continue;
        const mv = matVec(M, [u, v, w]);
        if (
          mv[0] === targetEigenvalue * u &&
          mv[1] === targetEigenvalue * v &&
          mv[2] === targetEigenvalue * w
        ) {
          return normalizeIntVec([u, v, w]);
        }
      }
    }
  }
  return undefined;
}


/**
 * Classify a Seitz operation (W, w) per International Tables Vol. A Chapter 11.2:
 * Computes W^m + W^{m-1} + ... + I applied to w to extract the intrinsic screw/glide translation!
 */
// lattice membership for vectors in 1/24 units, with the centring vectors of the group (cent24 includes 0,0,0)
function inLattice24(v: Vec3, cent24: Vec3[]): boolean {
  return cent24.some((c) => [0, 1, 2].every((i) => (((v[i] - c[i]) % 24) + 24) % 24 === 0));
}
const SUBS = ['₀', '₁', '₂', '₃', '₄', '₅'];
function frac24(n: number, d = 24): string {
  const g = (a: number, b: number): number => (b === 0 ? Math.abs(a) : g(b, a % b));
  if (n === 0) return '0';
  const k = g(n, d);
  return d / k === 1 ? `${n / k}` : `${n / k}/${d / k}`;
}
/** rotation sense of W about u: +1 anticlockwise seen from the tip of u (Cartesian handedness of the fractional basis is right-handed) */
function rotSense(W: Matrix3x3, u: Vec3): number {
  for (const v of [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as Vec3[]) {
    const wv = matVec(W, v);
    const d = u[0] * (v[1] * wv[2] - v[2] * wv[1]) - u[1] * (v[0] * wv[2] - v[2] * wv[0]) + u[2] * (v[0] * wv[1] - v[1] * wv[0]);
    if (Math.abs(d) > 1e-9) return Math.sign(d);
  }
  return 1;
}

/**
 * Classify a Seitz operation (W, w) per ITA Vol. A: intrinsic (screw/glide) part t = (1/n)(I + W + … + W^(n-1)) w,
 * judged modulo the FULL lattice, centring translations included (cent24), so e.g. 3 + (½,½,½) in an I lattice is a
 * rotation, and a screw subscript is counted in units of the shortest lattice vector along the axis.
 */
export function classifySeitzOp(W: Matrix3x3, w24Raw: Vec3, cent24: Vec3[] = [[0, 0, 0]], hexAxes = false): SeitzOp {
  const w24: Vec3 = [mod24(w24Raw[0]), mod24(w24Raw[1]), mod24(w24Raw[2])];
  const det = matDet(W);
  const tr = matTrace(W);
  const xyz = formatXyz(W, w24);
  const id = seitzKey(W, w24);

  // Order determination via trace & det (IUCr Vol A Table 11.2.1.1)
  if (det === 1 && tr === 3) {
    const isZero = w24[0] === 0 && w24[1] === 0 && w24[2] === 0;
    return {
      id,
      W,
      w24,
      xyz,
      kind: isZero ? 'identity' : 'translation',
      order: 1,
      det: 1,
      symbol: isZero ? '1' : `t(${formatFraction24(w24[0]) || '0'},${formatFraction24(w24[1]) || '0'},${formatFraction24(w24[2]) || '0'})`,
      description: isZero ? '恒等操作 1' : '点阵带心纯平移 t',
    };
  }

  if (det === -1 && tr === -3) {
    // Inversion center at w/2 mod 1/2
    return {
      id,
      W,
      w24,
      xyz,
      kind: 'inversion',
      order: 2,
      det: -1,
      symbol: '1̄',
      description: '反演中心 1̄',
    };
  }

  // Rotation / Rotoinversion order
  let order = 2;
  if (det === 1) {
    // tr in {-1 -> 2, 0 -> 3, 1 -> 4, 2 -> 6}
    if (tr === -1) order = 2;
    else if (tr === 0) order = 3;
    else if (tr === 1) order = 4;
    else if (tr === 2) order = 6;
  } else {
    // det === -1: tr in {1 -> m (order 2), 0 -> -3 (order 6), -1 -> -4 (order 4), -2 -> -6 (order 6)}
    if (tr === 1) order = 2; // mirror / glide
    else if (tr === 0) order = 6; // -3
    else if (tr === -1) order = 4; // -4
    else if (tr === -2) order = 6; // -6
  }

  // Compute intrinsic translation sum S = (I + W + W^2 + ... + W^{order-1}) * w
  // An operation has zero intrinsic screw/glide component (modulo lattice translations!)
  // iff S/24 has integer entries (wait: for centered cells, modulo centering translations,
  // here S = order * w_intrinsic in units of 24, so w_intrinsic = S / (24 * order)).
  let Wpow: Matrix3x3 = I3;
  const sumW24: Vec3 = [0, 0, 0];
  for (let k = 0; k < order; k++) {
    const term = matVec(Wpow, w24);
    sumW24[0] += term[0];
    sumW24[1] += term[1];
    sumW24[2] += term[2];
    Wpow = matMul(Wpow, W);
  }
  // Intrinsic shift in fractional coordinates (mod 1): (sumW24 / (24 * order)) mod 1
  const denom = 24 * order;
  const rem: Vec3 = [
    ((sumW24[0] % denom) + denom) % denom,
    ((sumW24[1] % denom) + denom) % denom,
    ((sumW24[2] % denom) + denom) % denom,
  ];
  const hasIntrinsic = rem[0] !== 0 || rem[1] !== 0 || rem[2] !== 0;
  const intrinsicShift: Vec3 = [rem[0] / denom, rem[1] / denom, rem[2] / denom];

  if (det === 1) {
    const axis = findInvariantVector(W, 1) ?? [0, 0, 1];
    const axisLabel = `[${axis[0]} ${axis[1]} ${axis[2]}]`;
    // shortest lattice vector along the axis: axis/dv for the largest dv that is still a lattice vector
    let dv = 1;
    for (const d of [12, 6, 4, 3, 2]) {
      const T = axis.map((x) => (x * 24) / d);
      if (T.every((x) => Number.isInteger(x)) && inLattice24(T as Vec3, cent24)) { dv = d; break; }
    }
    // t = sumW24 / (24·order) is parallel to the axis: t = lam · axis, lam in units of the period axis/dv
    const i = [0, 1, 2].find((k) => axis[k] !== 0)!;
    const lam = (sumW24[i] / denom / axis[i]) * dv; // in periods
    let f = lam - Math.floor(lam + 1e-9);
    if (f > 1 - 1e-9) f = 0;
    let p = Math.round(f * order);
    if (Math.abs(f * order - p) > 1e-6) p = -1;
    if (p > 0 && order > 2 && rotSense(W, axis) < 0) p = order - p;
    if (p === 0) {
      return { id, W, w24, xyz, kind: 'rotation', order, det: 1, symbol: `${order}`, description: `${order} 次纯旋转轴 // ${axisLabel}`, axisOrNormal: axis, intrinsicShift: [0, 0, 0] };
    }
    const sym = p > 0 ? `${order}${SUBS[p]}` : `${order}_s`;
    return { id, W, w24, xyz, kind: 'screw', order, det: 1, symbol: sym, description: `${sym} 螺旋轴 // ${axisLabel}`, axisOrNormal: axis, intrinsicShift };
  }

  // Improper operations (det === -1)
  if (tr === 1) {
    // Mirror or glide plane. Normal = the direct-space direction it reverses (W u = −u), written ⊥ [u v w].
    const normal = findInvariantVector(W, -1) ?? [0, 0, 1];
    const planeLabel = `[${normal[0]} ${normal[1]} ${normal[2]}]`;
    // glide vector t = (w + W w)/2, in 1/48 units here (denom = 48); work in 1/24 when possible
    const t48: Vec3 = [sumW24[0], sumW24[1], sumW24[2]];
    const isMirror = t48.every((x) => x % 2 === 0) && inLattice24(t48.map((x) => x / 2) as Vec3, cent24);
    if (isMirror) {
      return { id, W, w24, xyz, kind: 'mirror', order: 2, det: -1, symbol: 'm', description: `镜面 m ⊥ ${planeLabel}`, axisOrNormal: normal, intrinsicShift: [0, 0, 0] };
    }
    const inPlane = (v: Vec3) => { const wv = matVec(W, v); return wv[0] === v[0] && wv[1] === v[1] && wv[2] === v[2]; };
    const same = (c24: Vec3) => t48.every((x, k) => (x - 2 * c24[k]) % 2 === 0) && inLattice24(t48.map((x, k) => (x - 2 * c24[k]) / 2) as Vec3, cent24);
    const match = (cands: Vec3[]) => cands.some((c) => inPlane(c) && same(c));
    const axial = (['a', 'b', 'c'] as const).filter((_, k) => match([[0, 1, 2].map((j) => (j === k ? 12 : 0)) as Vec3]));
    let glideSym = 'g';
    if (axial.length > 1) glideSym = 'e';
    else if (axial.length === 1) glideSym = axial[0];
    else if (!hexAxes) {
      // n and d glide vectors are defined on orthogonal-type axes; on hexagonal axes other glides are written g
      const nC: Vec3[] = [[12, 12, 0], [12, -12, 0], [0, 12, 12], [0, 12, -12], [12, 0, 12], [12, 0, -12], [12, 12, 12], [12, -12, 12], [12, 12, -12], [-12, 12, 12]];
      const dC: Vec3[] = [];
      for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
        dC.push([6, 6 * s1, 0], [0, 6, 6 * s1], [6, 0, 6 * s1], [6, 6 * s1, 6 * s2]);
      }
      if (match(nC)) glideSym = 'n';
      else if (match(dC)) glideSym = 'd';
    }
    // glide vector shown for g (ITA writes such planes as g with their glide vector)
    // shortest representative of the glide vector modulo the in-plane lattice
    let best: number[] = t48.map((x) => x / 2), bl = Infinity;
    for (const c of cent24) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) {
      const L: Vec3 = [c[0] + 24 * i, c[1] + 24 * j, c[2] + 24 * k];
      if (!inPlane(L)) continue;
      const v = t48.map((x, q) => x / 2 - L[q]);
      const l = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
      if (l < bl - 1e-9) { bl = l; best = v; }
    }
    const gv = best.map((x) => (x < 0 ? '−' : '') + frac24(Math.round(Math.abs(x) * 2), 48)).join(', ');
    return { id, W, w24, xyz, kind: 'glide', order: 2, det: -1, symbol: glideSym, description: glideSym === 'g' ? `g (${gv})` : `${glideSym} 滑移面 ⊥ ${planeLabel}`, axisOrNormal: normal, intrinsicShift };
  }

  // Rotoinversion: -3 (tr=0), -4 (tr=-1), -6 (tr=-2)
  const rotoSym = tr === 0 ? '3̄' : tr === -1 ? '4̄' : '6̄';
  const axis = findInvariantVector(W, -1) ?? [0, 0, 1];
  return {
    id,
    W,
    w24,
    xyz,
    kind: 'rotoinversion',
    order,
    det: -1,
    symbol: rotoSym,
    description: `${rotoSym} 旋转反演轴 // [${axis[0]} ${axis[1]} ${axis[2]}]`,
    axisOrNormal: axis,
    intrinsicShift,
  };
}

/**
 * Parse a standard IUCr Hall Symbol and close the matrix-translation group modulo 1!
 */
export function generateSpaceGroupOperations(hallRaw: string): SeitzOp[] {
  const hall = hallRaw.trim();
  // Extract optional origin shift "(vx vy vz)" at end (in twelfths)
  let originShift24: Vec3 | null = null;
  let coreHall = hall;
  const parenMatch = hall.match(/^(.*?)\(\s*(-?\d+)\s+(-?\d+)\s+(-?\d+)\s*\)$/);
  if (parenMatch) {
    coreHall = parenMatch[1].trim();
    originShift24 = [
      parseInt(parenMatch[2], 10) * 2,
      parseInt(parenMatch[3], 10) * 2,
      parseInt(parenMatch[4], 10) * 2,
    ];
  }

  const tokens = coreHall.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) throw new Error(`Empty Hall symbol`);

  let latticeToken = tokens[0];
  let centrosymmetricOrigin = false;
  if (latticeToken.startsWith('-')) {
    centrosymmetricOrigin = true;
    latticeToken = latticeToken.slice(1);
  }
  const centering = latticeToken.toUpperCase() as CenteringSymbol;
  const centerings24 = centeringTranslations24(centering);

  const generators: Array<{ W: Matrix3x3; w24: Vec3 }> = [
    { W: I3, w24: [0, 0, 0] },
  ];

  for (const c of centerings24) {
    if (c[0] !== 0 || c[1] !== 0 || c[2] !== 0) {
      generators.push({ W: I3, w24: c });
    }
  }
  if (centrosymmetricOrigin) {
    generators.push({ W: INV3, w24: [0, 0, 0] });
  }

  let prevOrder = 1;
  let prevAxis = 'z';

  for (let idx = 1; idx < tokens.length; idx++) {
    let tok = tokens[idx];
    let improper = false;
    if (tok.startsWith('-')) {
      improper = true;
      tok = tok.slice(1);
    }
    const orderChar = tok[0];
    const order = parseInt(orderChar, 10);
    if (![1, 2, 3, 4, 6].includes(order)) {
      throw new Error(`Invalid rotation order '${orderChar}' in Hall symbol '${hallRaw}'`);
    }
    let rest = tok.slice(1);

    // Axis symbol: x, y, z, ', ", = (Spglib alias for "), *
    let axis = '';
    if (rest.length > 0 && ['x', 'y', 'z', "'", '"', '=', '*'].includes(rest[0])) {
      axis = rest[0] === '=' ? '"' : rest[0];
      rest = rest.slice(1);
    } else {
      // Hall default axis rules (IT Vol. B Table A1.4.2.4):
      if (order === 1) {
        axis = 'z';
      } else if (idx === 1) {
        axis = 'z';
      } else if (idx === 2) {
        if (order === 2) {
          if (prevOrder === 2 || prevOrder === 4) {
            axis = prevAxis === 'z' ? 'x' : prevAxis === 'x' ? 'y' : 'z';
          } else if (prevOrder === 3 || prevOrder === 6) {
            axis = "'";
          } else {
            axis = 'x';
          }
        } else if (order === 3) {
          axis = '*';
        } else {
          axis = 'z';
        }
      } else {
        axis = order === 3 ? '*' : 'z';
      }
    }

    const baseW = properRotationMatrix(order, axis);
    const W = improper ? matScale(baseW, -1) : baseW;

    const w24: Vec3 = [0, 0, 0];
    for (const ch of rest) {
      if (ch in TRANSLATION_SUBSCRIPTS_24) {
        const sub = TRANSLATION_SUBSCRIPTS_24[ch];
        w24[0] = mod24(w24[0] + sub[0]);
        w24[1] = mod24(w24[1] + sub[1]);
        w24[2] = mod24(w24[2] + sub[2]);
      } else if (ch >= '1' && ch <= '5') {
        const p = parseInt(ch, 10);
        const shift = Math.round((24 * p) / order);
        if (axis === 'x') w24[0] = mod24(w24[0] + shift);
        else if (axis === 'y') w24[1] = mod24(w24[1] + shift);
        else w24[2] = mod24(w24[2] + shift);
      } else {
        throw new Error(`Unknown translation char '${ch}' in Hall symbol '${hallRaw}'`);
      }
    }

    generators.push({ W, w24 });
    prevOrder = order;
    prevAxis = axis;
  }

  // Apply origin shift if specified (Hall's change-of-basis V = (I|v)): (I|v)(W|w)(I|−v) ⇒ w' = w − (W − I) v
  const shiftedGenerators = originShift24
    ? generators.map(({ W, w24 }) => {
        const wv = matVec(W, originShift24!);
        return {
          W,
          w24: [
            mod24(w24[0] - wv[0] + originShift24![0]),
            mod24(w24[1] - wv[1] + originShift24![1]),
            mod24(w24[2] - wv[2] + originShift24![2]),
          ] as Vec3,
        };
      })
    : generators;

  // Group closure via BFS over (W, w24 mod 24)
  const map = new Map<string, { W: Matrix3x3; w24: Vec3 }>();
  const queue: Array<{ W: Matrix3x3; w24: Vec3 }> = [];

  for (const g of shiftedGenerators) {
    const k = seitzKey(g.W, g.w24);
    if (!map.has(k)) {
      const clean = {
        W: g.W,
        w24: [mod24(g.w24[0]), mod24(g.w24[1]), mod24(g.w24[2])] as Vec3,
      };
      map.set(k, clean);
      queue.push(clean);
    }
  }

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const g of shiftedGenerators) {
      // Product cur * g: (W1, w1)(W2, w2) = (W1*W2, W1*w2 + w1)
      const Wprod = matMul(cur.W, g.W);
      const w1w2 = matVec(cur.W, g.w24);
      const wProd: Vec3 = [
        mod24(w1w2[0] + cur.w24[0]),
        mod24(w1w2[1] + cur.w24[1]),
        mod24(w1w2[2] + cur.w24[2]),
      ];
      const k = seitzKey(Wprod, wProd);
      if (!map.has(k)) {
        if (map.size > 256) {
          throw new Error(`Group closure exceeded 256 operations for Hall symbol '${hallRaw}'`);
        }
        const next = { W: Wprod, w24: wProd };
        map.set(k, next);
        queue.push(next);
      }
    }
  }

  const all = Array.from(map.values());
  const cent24 = all.filter(({ W }) => matTrace(W) === 3 && matDet(W) === 1).map(({ w24 }) => w24);
  const hexAxes = all.some(({ W }) => W.some((row) => row.filter((x) => x !== 0).length > 1));
  return all.map(({ W, w24 }) => classifySeitzOp(W, w24, cent24, hexAxes));
}

const SG_CACHE = new Map<number, SeitzOp[]>();

export function getCachedSpaceGroupOps(sg: SpaceGroupEntry): SeitzOp[] {
  let ops = SG_CACHE.get(sg.number);
  if (!ops) {
    ops = generateSpaceGroupOperations(sg.hall);
    SG_CACHE.set(sg.number, ops);
  }
  return ops;
}

/**
 * Extract unique point-group matrices W from space-group operations (Factor group G/T ≅ P)
 */
export function extractPointGroupMatrices(ops: SeitzOp[]): Matrix3x3[] {
  const seen = new Map<string, Matrix3x3>();
  for (const op of ops) {
    const k = matKey(op.W);
    if (!seen.has(k)) seen.set(k, op.W);
  }
  return Array.from(seen.values());
}

/**
 * Generate Laue group matrices <P, -I> by adjoining inversion to P
 */
export function extractLaueGroupMatrices(pointMatrices: Matrix3x3[]): Matrix3x3[] {
  const seen = new Map<string, Matrix3x3>();
  for (const W of pointMatrices) {
    seen.set(matKey(W), W);
    const negW = matScale(W, -1);
    seen.set(matKey(negW), negW);
  }
  return Array.from(seen.values());
}

/**
 * Get the full Holohedry point-group matrices H(T) of the bare lattice
 */
const HOLOHEDRY_HALL: Record<HolohedrySymbol, string> = {
  '-1': '-P 1',
  '2/m': '-P 2y',
  'mmm': '-P 2 2',
  '-3m': '-R 3 2"',
  '4/mmm': '-P 4 2',
  '6/mmm': '-P 6 2',
  'm-3m': '-P 4 2 3',
};

const HOLOHEDRY_MAT_CACHE = new Map<HolohedrySymbol, Matrix3x3[]>();

export function getHolohedryMatrices(holo: HolohedrySymbol): Matrix3x3[] {
  let mats = HOLOHEDRY_MAT_CACHE.get(holo);
  if (!mats) {
    const ops = generateSpaceGroupOperations(HOLOHEDRY_HALL[holo]);
    mats = extractPointGroupMatrices(ops);
    HOLOHEDRY_MAT_CACHE.set(holo, mats);
  }
  return mats;
}

export interface CellParameters {
  a: number;
  b: number;
  c: number;
  alpha: number;
  beta: number;
  gamma: number;
}

export interface CellBasis {
  aVec: Vec3;
  bVec: Vec3;
  cVec: Vec3;
  /** Direct fractional -> Cartesian: r_cart = fracToCart(u,v,w) */
  fracToCart: (f: Vec3) => Vec3;
  /** Reciprocal (h,k,l) -> Cartesian reciprocal vector q (without 2π, i.e. 1/Å) */
  hklToRecipCart: (hkl: Vec3) => Vec3;
}

export function buildCellBasis(cell: CellParameters): CellBasis {
  const { a, b, c, alpha, beta, gamma } = cell;
  const deg = Math.PI / 180;
  const ca = Math.cos(alpha * deg);
  const cb = Math.cos(beta * deg);
  const cg = Math.cos(gamma * deg);
  const sg = Math.sin(gamma * deg);

  const aVec: Vec3 = [a, 0, 0];
  const bVec: Vec3 = [b * cg, b * sg, 0];
  const cx = c * cb;
  const cy = (c * (ca - cb * cg)) / sg;
  const cz = Math.sqrt(Math.max(1e-8, c * c - cx * cx - cy * cy));
  const cVec: Vec3 = [cx, cy, cz];

  // Volume V = a · (b × c)
  const crossBC: Vec3 = [
    bVec[1] * cVec[2] - bVec[2] * cVec[1],
    bVec[2] * cVec[0] - bVec[0] * cVec[2],
    bVec[0] * cVec[1] - bVec[1] * cVec[0],
  ];
  const crossCA: Vec3 = [
    cVec[1] * aVec[2] - cVec[2] * aVec[1],
    cVec[2] * aVec[0] - cVec[0] * aVec[2],
    cVec[0] * aVec[1] - cVec[1] * aVec[0],
  ];
  const crossAB: Vec3 = [
    aVec[1] * bVec[2] - aVec[2] * bVec[1],
    aVec[2] * bVec[0] - aVec[0] * bVec[2],
    aVec[0] * bVec[1] - aVec[1] * bVec[0],
  ];
  const vol = aVec[0] * crossBC[0] + aVec[1] * crossBC[1] + aVec[2] * crossBC[2];

  const aStar: Vec3 = [crossBC[0] / vol, crossBC[1] / vol, crossBC[2] / vol];
  const bStar: Vec3 = [crossCA[0] / vol, crossCA[1] / vol, crossCA[2] / vol];
  const cStar: Vec3 = [crossAB[0] / vol, crossAB[1] / vol, crossAB[2] / vol];

  return {
    aVec,
    bVec,
    cVec,
    fracToCart: ([u, v, w]: Vec3): Vec3 => [
      u * aVec[0] + v * bVec[0] + w * cVec[0],
      u * aVec[1] + v * bVec[1] + w * cVec[1],
      u * aVec[2] + v * bVec[2] + w * cVec[2],
    ],
    hklToRecipCart: ([h, k, l]: Vec3): Vec3 => [
      h * aStar[0] + k * bStar[0] + l * cStar[0],
      h * aStar[1] + k * bStar[1] + l * cStar[1],
      h * aStar[2] + k * bStar[2] + l * cStar[2],
    ],
  };
}

export interface CrystalAtom {
  id: string;
  species: 'lattice' | 'A' | 'B' | 'C';
  frac: Vec3;
  f0: number;
  /** Anomalous imaginary scattering Δf'' used when resonant scattering is toggled on */
  fDoublePrime: number;
  founderIndex: number;
  opId: string;
  /** Real element; when set, intensities use its Cromer–Mann f0(sinθ/λ) and f′ */
  el?: ElementSym;
  /** Anomalous real part f′ (used with el) */
  fPrime?: number;
  /** other operations whose motif copy also uses this atom (atom on a special position, stored once) */
  alsoOps?: string[];
}

import { B_ISO, ELEMENTS, anomalous as anomTerms, f0 as formFactor, type DispersionPreset, type ElementSym } from './scattering.ts';

export type MotifMode = 'bare' | 'single' | 'polar' | 'chiral';

function wrap01(v: number): number {
  const r = ((v % 1) + 1) % 1;
  return r > 0.999999 ? 0 : r;
}

/**
 * Generate all symmetry-equivalent unit-cell atoms from the space group operations and chosen motif!
 */
export function buildUnitCellAtoms(
  sg: SpaceGroupEntry,
  motifMode: MotifMode,
  wyckoff: Vec3,
  motifSpread = 1.0,
  elems?: [ElementSym, ElementSym, ElementSym],
  dispersionPreset: DispersionPreset = 'strong'
): CrystalAtom[] {
  if (motifMode === 'bare') {
    // centring vectors from the group's own operations (A-centred Amm2 … must not fall back to the oS default C)
    const cvs = getCachedSpaceGroupOps(sg).filter((o) => o.kind === 'identity' || o.kind === 'translation').map((o) => o.w24.map((t) => t / 24) as Vec3);
    return cvs.map((cv, idx) => ({
      id: `lat-${idx}`,
      species: 'lattice',
      frac: [wrap01(cv[0]), wrap01(cv[1]), wrap01(cv[2])],
      f0: 14,
      fDoublePrime: 0,
      founderIndex: 0,
      opId: 'bare',
    }));
  }

  const ops = getCachedSpaceGroupOps(sg);
  const [x, y, z] = wyckoff;
  const s = 0.092 * motifSpread;

  // Define asymmetric-unit founder atoms:
  // - single: 1 atom at (x, y, z)
  // - polar: 2 distinct atoms (heavy resonant scatterer A + light scatterer B)
  // - chiral: 3 distinct atoms (A, B, C forming a right-handed chiral L-triad in fractional space!)
  const founders: Array<{ species: 'A' | 'B' | 'C'; pos: Vec3; f0: number; fpp: number }> = [
    { species: 'A', pos: [x, y, z], f0: 28, fpp: 11.5 }, // L3-edge resonant heavy scatterer
  ];
  if (motifMode === 'polar' || motifMode === 'chiral') {
    founders.push({
      species: 'B',
      pos: [x + s * 1.15, y + s * 0.35, z + s * 1.35],
      f0: 12,
      fpp: 0.2,
    });
  }
  if (motifMode === 'chiral') {
    founders.push({
      species: 'C',
      pos: [x - s * 0.45, y + s * 1.25, z + s * 0.25],
      f0: 7,
      fpp: 0.05,
    });
  }

  const atoms: CrystalAtom[] = [];
  const eps2 = 1e-5;

  founders.forEach((founder, fIdx) => {
    for (const op of ops) {
      const wr = matVec(op.W, founder.pos);
      const frac: Vec3 = [
        wrap01(wr[0] + op.w24[0] / 24),
        wrap01(wr[1] + op.w24[1] / 24),
        wrap01(wr[2] + op.w24[2] / 24),
      ];
      // Deduplicate special Wyckoff positions if founders land on symmetry elements
      const duplicate = atoms.find((existing) => {
        if (existing.species !== founder.species) return false;
        const dx = Math.min(Math.abs(existing.frac[0] - frac[0]), 1 - Math.abs(existing.frac[0] - frac[0]));
        const dy = Math.min(Math.abs(existing.frac[1] - frac[1]), 1 - Math.abs(existing.frac[1] - frac[1]));
        const dz = Math.min(Math.abs(existing.frac[2] - frac[2]), 1 - Math.abs(existing.frac[2] - frac[2]));
        return dx * dx + dy * dy + dz * dz < eps2;
      });
      if (duplicate) {
        // the atom sits on a symmetry element: counted once for F, but still a vertex of this op's motif copy
        if (duplicate.opId !== op.id) (duplicate.alsoOps ??= []).push(op.id);
      } else {
        atoms.push({
          id: `${founder.species}-${fIdx}-${atoms.length}`,
          species: founder.species,
          frac,
          f0: founder.f0,
          fDoublePrime: founder.fpp,
          founderIndex: fIdx,
          opId: op.id,
          ...(elems ? {
            el: elems[fIdx],
            f0: ELEMENTS[elems[fIdx]].Z,
            fPrime: anomTerms(elems[fIdx], dispersionPreset)[0],
            fDoublePrime: anomTerms(elems[fIdx], dispersionPreset)[1],
          } : {}),
        });
      }
    }
  });

  return atoms;
}

export type ExtinctionKind = 'none' | 'centering' | 'screw_glide';

export interface ExtinctionDiagnosis {
  kind: ExtinctionKind;
  causedByOp?: SeitzOp;
  reasonZh?: string;
}

/**
 * Exact theorem from International Tables Vol. A:
 * Reflection h=(h,k,l) is systematically absent under (W, w) iff W^T h = h and h · w ∉ Z!
 */
export function diagnoseExtinction(ops: SeitzOp[], hkl: Vec3): ExtinctionDiagnosis {
  // 1. Check pure Bravais centering translations first (W = I)
  for (const op of ops) {
    if (op.kind === 'translation') {
      const hw24 = hkl[0] * op.w24[0] + hkl[1] * op.w24[1] + hkl[2] * op.w24[2];
      if (mod24(hw24) !== 0) {
        return {
          kind: 'centering',
          causedByOp: op,
          reasonZh: `点阵带心消光：纯平移 (${op.xyz}) 导致相位差 2π(h·t) ≠ 2πn，全空间积分消光`,
        };
      }
    }
  }
  // 2. Check screw axes & glide planes (W^T h = h and h · w ∉ Z)
  for (const op of ops) {
    if (op.kind === 'identity' || op.kind === 'translation') continue;
    const wth = matTransposeVec(op.W, hkl);
    if (wth[0] === hkl[0] && wth[1] === hkl[1] && wth[2] === hkl[2]) {
      const hw24 = hkl[0] * op.w24[0] + hkl[1] * op.w24[1] + hkl[2] * op.w24[2];
      if (mod24(hw24) !== 0) {
        return {
          kind: 'screw_glide',
          causedByOp: op,
          reasonZh: `空间群系统消光：${op.description} (${op.xyz}) 在该倒易区保持 hkl 不变但引入非整数周相移，对称相消 F(hkl) ≡ 0`,
        };
      }
    }
  }
  return { kind: 'none' };
}

export interface ReflectionSpot {
  hkl: Vec3;
  qCart: Vec3;
  intensity: number;
  friedelPartnerIntensity: number;
  bijvoetRatio: number;
  phaseDeg: number;
  extinction: ExtinctionDiagnosis;
}

/**
 * Compute complex structure factor F(hkl) = Σ (f0_j + i Δf''_j) exp(2πi h·r_j) * exp(-B |q|² / 4)
 * When anomalousDispersion = false, Δf''_j = 0 so F(-h) = conj(F(h)) and |F(h)|² === |F(-h)|² (Friedel's Law)!
 * When anomalousDispersion = true, Δf''_j > 0 breaks Friedel's Law for non-centrosymmetric crystals!
 */
export function computeReflectionIntensity(
  atoms: CrystalAtom[],
  hkl: Vec3,
  qCart: Vec3,
  anomalousDispersion: boolean
): { intensity: number; phaseDeg: number } {
  const q2 = qCart[0] * qCart[0] + qCart[1] * qCart[1] + qCart[2] * qCart[2];
  // Mild Debye-Waller + atomic form factor falloff so spots look physically realistic across shells
  const falloff = Math.exp(-0.28 * q2);

  let re = 0;
  let im = 0;
  const twoPi = 2 * Math.PI;

  for (const atom of atoms) {
    const angle = twoPi * (hkl[0] * atom.frac[0] + hkl[1] * atom.frac[1] + hkl[2] * atom.frac[2]);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    let fRe: number;
    let fIm: number;
    if (atom.el) {
      // real element: f = f0(s) + f′ + i f″, with an isotropic Debye–Waller factor
      const sThL2 = q2 / 4; // (sinθ/λ)² = (1/2d)²
      const dw = Math.exp(-B_ISO * sThL2);
      fRe = (formFactor(atom.el, Math.sqrt(sThL2)) + (anomalousDispersion ? atom.fPrime ?? 0 : 0)) * dw;
      fIm = anomalousDispersion ? atom.fDoublePrime * dw : 0;
    } else {
      fRe = atom.f0 * falloff;
      fIm = anomalousDispersion ? atom.fDoublePrime * falloff : 0;
    }
    // (fRe + i fIm)(c + i s) = (fRe*c - fIm*s) + i(fRe*s + fIm*c)
    re += fRe * c - fIm * s;
    im += fRe * s + fIm * c;
  }

  const intensity = re * re + im * im;
  const phaseDeg = (Math.atan2(im, re) * 180) / Math.PI;
  return { intensity: intensity < 1e-6 ? 0 : intensity, phaseDeg };
}

/**
 * Compute the orbit of hkl in reciprocal space under a set of point matrices {W}:
 * Notice a point operation x' = W x acts on reciprocal Miller indices as h' = W^T h (or (W^{-1})^T h;
 * since W ∈ P is a group, {W^T : W ∈ P} = {(W^{-1})^T : W ∈ P} as a set!).
 */
export function computeReciprocalOrbit(matrices: Matrix3x3[], hkl: Vec3): Vec3[] {
  const seen = new Map<string, Vec3>();
  for (const W of matrices) {
    const hPrime = matTransposeVec(W, hkl);
    const k = `${hPrime[0]},${hPrime[1]},${hPrime[2]}`;
    if (!seen.has(k)) seen.set(k, hPrime);
  }
  return Array.from(seen.values());
}

export function getEffectiveSymmetrySummary(sg: SpaceGroupEntry, motifMode: MotifMode) {
  const holo = HOLOHEDRIES[sg.holohedry];
  const bravais = BRAVAIS_LATTICES[sg.bravais];
  if (motifMode === 'bare') {
    const bareLaue = sg.holohedry as LaueSymbol;
    return {
      isBareOverride: true,
      holohedry: holo,
      bravais,
      spaceGroupLabel: `${bravais.bareSpaceGroupSymbol} (No. ${bravais.bareSpaceGroupNumber} · 空点阵全对称)`,
      pointGroupSymbol: sg.holohedry,
      pointGroupPretty: holo.pretty,
      pointGroupOrder: holo.order,
      laueInfo: LAUE_GROUPS[bareLaue],
      isCentrosymmetric: true,
    };
  }
  const pg = POINT_GROUPS[sg.pointGroup];
  const laue = LAUE_GROUPS[sg.laueGroup];
  return {
    isBareOverride: false,
    holohedry: holo,
    bravais,
    spaceGroupLabel: `No. ${sg.number} · ${sg.hmPretty}`,
    pointGroupSymbol: pg.symbol,
    pointGroupPretty: pg.pretty,
    pointGroupOrder: pg.order,
    laueInfo: laue,
    isCentrosymmetric: pg.isCentrosymmetric,
  };
}
