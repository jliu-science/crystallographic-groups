export type CrystalFamily =
  | 'triclinic'
  | 'monoclinic'
  | 'orthorhombic'
  | 'tetragonal'
  | 'hexagonal'
  | 'cubic';

export type CrystalSystem =
  | 'triclinic'
  | 'monoclinic'
  | 'orthorhombic'
  | 'tetragonal'
  | 'trigonal'
  | 'hexagonal'
  | 'cubic';

export type LatticeSystem =
  | 'triclinic'
  | 'monoclinic'
  | 'orthorhombic'
  | 'tetragonal'
  | 'rhombohedral'
  | 'hexagonal'
  | 'cubic';

export type HolohedrySymbol =
  | '-1'
  | '2/m'
  | 'mmm'
  | '-3m'
  | '4/mmm'
  | '6/mmm'
  | 'm-3m';

export type LaueSymbol =
  | '-1'
  | '2/m'
  | 'mmm'
  | '-3'
  | '-3m'
  | '4/m'
  | '4/mmm'
  | '6/m'
  | '6/mmm'
  | 'm-3'
  | 'm-3m';

export type CenteringSymbol = 'P' | 'A' | 'B' | 'C' | 'I' | 'F' | 'R';

export type BravaisSymbol =
  | 'aP'
  | 'mP'
  | 'mS'
  | 'oP'
  | 'oS'
  | 'oI'
  | 'oF'
  | 'tP'
  | 'tI'
  | 'hR'
  | 'hP'
  | 'cP'
  | 'cI'
  | 'cF';

export type PointGroupSymbol =
  | '1' | '-1'
  | '2' | 'm' | '2/m'
  | '222' | 'mm2' | 'mmm'
  | '4' | '-4' | '4/m' | '422' | '4mm' | '-42m' | '4/mmm'
  | '3' | '-3' | '32' | '3m' | '-3m'
  | '6' | '-6' | '6/m' | '622' | '6mm' | '-6m2' | '6/mmm'
  | '23' | 'm-3' | '432' | '-43m' | 'm-3m';

export type Matrix3x3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number]
];

export type Vec3 = [number, number, number];

export type OperationKind =
  | 'identity'
  | 'translation'
  | 'inversion'
  | 'rotation'
  | 'screw'
  | 'mirror'
  | 'glide'
  | 'rotoinversion';

export interface SeitzOp {
  id: string;
  W: Matrix3x3;
  /** Exact translation vector modulo 24, representing w = w24 / 24 */
  w24: Vec3;
  /** Exact rational xyz string, e.g. "-y, x, z+1/4" */
  xyz: string;
  kind: OperationKind;
  /** Rotation or rotoinversion order (1, 2, 3, 4, 6) */
  order: number;
  /** +1 proper, -1 improper */
  det: 1 | -1;
  /** Human-readable IUCr description in Chinese/symbol */
  symbol: string;
  description: string;
  /** Direction vector [u,v,w] in fractional space for axis or plane normal (h,k,l) */
  axisOrNormal?: Vec3;
  /** Intrinsic translation part parallel to axis/plane (screw/glide vector in fractional coords) */
  intrinsicShift?: Vec3;
}

export interface HolohedryInfo {
  symbol: HolohedrySymbol;
  pretty: string;
  latticeSystem: LatticeSystem;
  latticeSystemZh: string;
  latticeSystemEn: string;
  order: number;
  bravaisTypes: BravaisSymbol[];
  metricSummary: string;
  defaultCell: { a: number; b: number; c: number; alpha: number; beta: number; gamma: number };
  descriptionZh: string;
}

export interface BravaisInfo {
  symbol: BravaisSymbol;
  centering: CenteringSymbol;
  latticeSystem: LatticeSystem;
  holohedry: HolohedrySymbol;
  bareSpaceGroupNumber: number;
  bareSpaceGroupSymbol: string;
  multiplicity: number;
  centeringVectors: Vec3[];
  extinctionRule: string;
  nameZh: string;
  nameEn: string;
}

export interface LaueGroupInfo {
  symbol: LaueSymbol;
  pretty: string;
  order: number;
  crystalSystem: CrystalSystem;
  isHolohedral: boolean;
  pointGroups: PointGroupSymbol[];
  descriptionZh: string;
  diffractionNoteZh: string;
}

export interface PointGroupInfo {
  symbol: PointGroupSymbol;
  pretty: string;
  schoenflies: string;
  order: number;
  crystalSystem: CrystalSystem;
  crystalFamily: CrystalFamily;
  laueGroup: LaueSymbol;
  isCentrosymmetric: boolean;
  isPolar: boolean;
  isChiral: boolean;
  isEnantiomorphic: boolean;
}

export interface SpaceGroupEntry {
  number: number;
  hmShort: string;
  hmPretty: string;
  schoenflies: string;
  hall: string;
  crystalSystem: CrystalSystem;
  latticeSystem: LatticeSystem;
  centering: CenteringSymbol;
  bravais: BravaisSymbol;
  holohedry: HolohedrySymbol;
  laueGroup: LaueSymbol;
  pointGroup: PointGroupSymbol;
  isSymmorphic: boolean;
  enantiomorphPartner?: number;
  example?: string;
}

export interface SpotlightCase {
  id: string;
  spaceGroupNumber: number;
  titleZh: string;
  badgeZh: string;
  materialZh: string;
  formula: string;
  keyInsightZh: string;
  recommendedMotif: 'single' | 'polar' | 'chiral';
  defaultWyckoff: Vec3;
  recommendedSlice: 'hk0' | 'h0l' | '0kl' | 'hk1';
}
