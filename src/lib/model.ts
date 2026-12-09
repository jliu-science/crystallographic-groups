import {
  BRAVAIS_LATTICES,
  HOLOHEDRIES,
  LAUE_GROUPS,
  POINT_GROUPS,
} from '../crystallography/iucrHierarchy.ts';
import {
  buildCellBasis,
  extractLaueGroupMatrices,
  extractPointGroupMatrices,
  getCachedSpaceGroupOps,
  getHolohedryMatrices,
  type CellBasis,
} from '../crystallography/symmetryEngine.ts';
import type { Matrix3x3, SeitzOp, SpaceGroupEntry, Vec3 } from '../crystallography/types.ts';

export const SYSTEM_EN: Record<string, string> = {
  triclinic: 'Triclinic',
  monoclinic: 'Monoclinic',
  orthorhombic: 'Orthorhombic',
  tetragonal: 'Tetragonal',
  trigonal: 'Trigonal',
  hexagonal: 'Hexagonal',
  rhombohedral: 'Rhombohedral',
  cubic: 'Cubic',
};

export interface GroupModel {
  sg: SpaceGroupEntry;
  ops: SeitzOp[];
  P: Matrix3x3[];
  L: Matrix3x3[];
  H: Matrix3x3[];
  pgPretty: string;
  lauePretty: string;
  holoPretty: string;
  centering: string;
  bravaisName: string;
  basis: CellBasis;
  cellLabel: string;
  isCentro: boolean;
  isChiral: boolean;
  isPolar: boolean;
}

const cache = new Map<number, GroupModel>();

export type Cell = { a: number; b: number; c: number; alpha: number; beta: number; gamma: number };

/** A smaller version of the holohedry's default cell, for schematic pictures: about 5× fewer reciprocal-lattice points. */
export function schematicCell(sg: SpaceGroupEntry): Cell {
  const c = HOLOHEDRIES[sg.holohedry].defaultCell;
  const f = (x: number) => Math.round(x * 0.6 * 10) / 10;
  return { a: f(c.a), b: f(c.b), c: f(c.c), alpha: c.alpha, beta: c.beta, gamma: c.gamma };
}

/** Group model; pass `cellOverride` to use a real unit cell (e.g. from a CIF) instead of the holohedry's default cell. */
export function groupModel(sg: SpaceGroupEntry, cellOverride?: Cell): GroupModel {
  const hit = cellOverride ? undefined : cache.get(sg.number);
  if (hit) return hit;
  const ops = getCachedSpaceGroupOps(sg);
  const P = extractPointGroupMatrices(ops);
  const L = extractLaueGroupMatrices(P);
  const H = getHolohedryMatrices(sg.holohedry);
  const holo = HOLOHEDRIES[sg.holohedry];
  const pg = POINT_GROUPS[sg.pointGroup];
  const cell = cellOverride ?? holo.defaultCell;
  const m: GroupModel = {
    sg,
    ops,
    P,
    L,
    H,
    pgPretty: pg.pretty,
    lauePretty: LAUE_GROUPS[sg.laueGroup].pretty,
    holoPretty: holo.pretty,
    centering: sg.centering,
    bravaisName: BRAVAIS_LATTICES[sg.bravais].nameEn,
    basis: buildCellBasis(cell),
    cellLabel: `a=${cell.a} b=${cell.b} c=${cell.c} Å, α=${cell.alpha}° β=${cell.beta}° γ=${cell.gamma}°`,
    isCentro: pg.isCentrosymmetric,
    isChiral: pg.isChiral,
    isPolar: pg.isPolar,
  };
  if (!cellOverride) cache.set(sg.number, m);
  return m;
}

export function fmtVec(v?: Vec3): string {
  if (!v) return '';
  return `[${v.map((x) => Math.round(x)).join(' ')}]`;
}

function frac(x: number): string {
  const r = Math.round(x * 24);
  if (r === 0) return '0';
  const g = gcd(r, 24);
  const n = r / g;
  const d = 24 / g;
  return d === 1 ? `${n}` : `${n}/${d}`;
}
function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

const SUB = ['₀', '₁', '₂', '₃', '₄', '₅'];

/**
 * Screw-axis symbol n_p. The engine gives p for the operation itself; for a
 * rotation of negative sense (e.g. 4⁻ with t = 3/4) the axis is n_(n-p).
 */
export function screwSymbol(op: SeitzOp): string {
  return op.symbol; // the engine works out n_p against the full (centred) lattice and the rotation sense
}

/** Short English description of a Seitz operation. */
export function describeOp(op: SeitzOp): string {
  const ax = fmtVec(op.axisOrNormal);
  switch (op.kind) {
    case 'identity':
      return 'Identity';
    case 'translation':
      return `Centring translation (${op.w24.map((t) => frac(t / 24)).join(', ')})`;
    case 'inversion':
      return 'Inversion centre';
    case 'rotation':
      return `${op.order}-fold rotation ∥ ${ax}`;
    case 'screw':
      return `${screwSymbol(op)} screw axis ∥ ${ax}`;
    case 'mirror':
      return `Mirror ⊥ ${ax}`;
    case 'glide':
      return op.symbol === 'g' ? `Glide plane ⊥ ${ax}, glide vector ${op.description.replace(/^g /, '')}` : op.symbol === 'e' ? `e-glide (double glide) ⊥ ${ax}` : `${op.symbol}-glide ⊥ ${ax}`;
    case 'rotoinversion':
      return `${op.symbol} rotoinversion ∥ ${ax}`;
    default:
      return op.symbol;
  }
}

export const KIND_COLOR: Record<string, string> = {
  identity: 'var(--muted)',
  translation: 'var(--lat)',
  inversion: 'var(--laue)',
  rotation: 'var(--pt)',
  rotoinversion: 'var(--pt)',
  mirror: 'var(--pt)',
  screw: 'var(--sg)',
  glide: 'var(--sg)',
};

/** Does this operation have a translation part that is not just a lattice/centring vector? */
export function isTranslational(op: SeitzOp): boolean {
  return op.kind === 'screw' || op.kind === 'glide' || op.kind === 'translation';
}

export interface Example {
  sg: number;
  title: string;
  tag: string;
  text: string;
  motif: 'single' | 'polar' | 'chiral';
  wyckoff: Vec3;
  slice: 'hk0' | 'h0l' | '0kl' | 'hk1';
}

export const EXAMPLES: Example[] = [
  {
    sg: 76,
    title: 'P4₁',
    tag: 'All three differ',
    text:
      'The tetragonal lattice has symmetry 4/mmm (order 16), so the spots sit on a square grid. The chiral basis keeps only the 4-fold axis: point group 4 (order 4). Friedel adds 1̄, so intensities show 4/m (order 8): I(210) ≠ I(120) even though both spots are the same distance from the origin. The 4₁ screw leaves 00l absent unless l = 4n.',
    motif: 'chiral',
    wyckoff: [0.23, 0.11, 0.16],
    slice: 'hk0',
  },
  {
    sg: 14,
    title: 'P2₁/c',
    tag: 'All three equal',
    text:
      'Point group, Laue group and lattice group are all 2/m. Intensity symmetry cannot tell the monoclinic P groups (P2, P2₁, Pm, Pc, P2/m, P2₁/m, P2/c, P2₁/c) apart; the systematic absences narrow them down: 0k0 with k odd (2₁ screw) and h0l with l odd (c-glide).',
    motif: 'chiral',
    wyckoff: [0.22, 0.17, 0.19],
    slice: 'h0l',
  },
  {
    sg: 205,
    title: 'Pa3̄',
    tag: 'Laue below lattice',
    text:
      'Cubic lattice, m3̄m (order 48). The basis removes the 4-fold axes, leaving Laue group m3̄ (order 24). Spot positions look fully cubic, but I(hk0) ≠ I(kh0). Planning a strategy in m3̄m would assume twice as many equivalents as really exist.',
    motif: 'chiral',
    wyckoff: [0.38, 0.16, 0.22],
    slice: 'hk0',
  },
  {
    sg: 154,
    title: 'P3₂21',
    tag: 'Trigonal on a hexagonal lattice',
    text:
      'α-quartz is trigonal, but its lattice is hexagonal primitive (hP), symmetry 6/mmm (order 24). Point group 32 (order 6), Laue group 3̄m1 (order 12). Lattice group and Laue group differ by a factor of 2.',
    motif: 'chiral',
    wyckoff: [0.47, 0.18, 0.12],
    slice: 'hk1',
  },
  {
    sg: 148,
    title: 'R3̄',
    tag: 'Rhombohedral lattice',
    text:
      'The rhombohedral lattice has symmetry 3̄m (order 12), with the centring condition −h+k+l = 3n in hexagonal axes. The basis lowers the Laue group to 3̄ (order 6).',
    motif: 'chiral',
    wyckoff: [0.24, 0.08, 0.25],
    slice: 'hk1',
  },
  {
    sg: 99,
    title: 'P4mm',
    tag: 'Friedel hides polarity',
    text:
      'Polar point group 4mm, no centre of symmetry. Without anomalous scattering the pattern shows 4/mmm, identical to P4/mmm. Switch on anomalous scattering to see I(hkl) ≠ I(h̄k̄l̄) in the h0l layer.',
    motif: 'chiral',
    wyckoff: [0.24, 0.24, 0.15],
    slice: 'h0l',
  },
];
