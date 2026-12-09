// Built-in example structures, read from CIF text at start-up.
// Only a minimal CIF reader: cell, space-group number/H-M symbol and the atom_site loop.

export interface CifAtom { label: string; el: string; x: number; y: number; z: number; occ: number }
export interface CifStructure {
  id: string;
  name: string;
  formula: string;
  sgNumber: number;
  hm: string;
  cell: { a: number; b: number; c: number; alpha: number; beta: number; gamma: number };
  atoms: CifAtom[];
  source: string;
}

const num = (v: string) => parseFloat(v.replace(/\(.*\)$/, '')); // drop s.u. in brackets: 5.6402(3) -> 5.6402
const unq = (v: string) => v.replace(/^['"]|['"]$/g, '').trim();

function tokens(line: string): string[] {
  const out: string[] = [];
  const re = /'([^']*)'|"([^"]*)"|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

export function parseCif(text: string, id: string, source: string): CifStructure {
  const lines = text.split(/\r?\n/).map((l) => l.replace(/#.*$/, '').trim()).filter(Boolean);
  const kv: Record<string, string> = {};
  let atoms: CifAtom[] = [];
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l === 'loop_') {
      const heads: string[] = [];
      let j = i + 1;
      while (j < lines.length && lines[j].startsWith('_')) heads.push(lines[j++].split(/\s+/)[0]);
      const rows: string[][] = [];
      while (j < lines.length && !lines[j].startsWith('_') && lines[j] !== 'loop_' && !lines[j].startsWith('data_')) rows.push(tokens(lines[j++]));
      if (heads.includes('_atom_site_fract_x')) {
        const col = (n: string) => heads.indexOf(n);
        const iL = col('_atom_site_label'), iT = col('_atom_site_type_symbol');
        const iX = col('_atom_site_fract_x'), iY = col('_atom_site_fract_y'), iZ = col('_atom_site_fract_z'), iO = col('_atom_site_occupancy');
        atoms = rows.map((r) => ({
          label: r[iL],
          el: (iT >= 0 ? r[iT] : r[iL]).replace(/[^A-Za-z].*$/, ''),
          x: num(r[iX]), y: num(r[iY]), z: num(r[iZ]),
          occ: iO >= 0 ? num(r[iO]) : 1,
        }));
      }
      i = j - 1;
      continue;
    }
    if (l.startsWith('_')) {
      const [k, ...rest] = tokens(l);
      kv[k] = rest.join(' ');
    }
  }
  const sgNumber = parseInt(kv['_space_group_IT_number'] ?? kv['_symmetry_Int_Tables_number'], 10);
  return {
    id,
    name: unq(kv['_chemical_name_mineral'] ?? kv['_chemical_name_common'] ?? kv['_chemical_name_systematic'] ?? id),
    formula: unq(kv['_chemical_formula_sum'] ?? ''),
    sgNumber,
    hm: unq(kv['_space_group_name_H-M_alt'] ?? kv['_symmetry_space_group_name_H-M'] ?? ''),
    cell: {
      a: num(kv['_cell_length_a']), b: num(kv['_cell_length_b']), c: num(kv['_cell_length_c']),
      alpha: num(kv['_cell_angle_alpha']), beta: num(kv['_cell_angle_beta']), gamma: num(kv['_cell_angle_gamma']),
    },
    atoms,
    source,
  };
}

// Rock salt, standard textbook description (Fm-3m, Na on 4a, Cl on 4b, a = 5.6402 Å at room temperature).
const NACL_CIF = `
data_NaCl
_chemical_name_mineral 'Halite'
_chemical_formula_sum 'Cl Na'
_space_group_IT_number 225
_space_group_name_H-M_alt 'F m -3 m'
_cell_length_a 5.6402
_cell_length_b 5.6402
_cell_length_c 5.6402
_cell_angle_alpha 90
_cell_angle_beta 90
_cell_angle_gamma 90
loop_
_atom_site_label
_atom_site_type_symbol
_atom_site_fract_x
_atom_site_fract_y
_atom_site_fract_z
_atom_site_occupancy
Na1 Na 0 0 0 1
Cl1 Cl 0.5 0.5 0.5 1
`;

export const EXAMPLES: CifStructure[] = [
  parseCif(NACL_CIF, 'nacl', 'Rock-salt structure, a = 5.6402 Å (standard room-temperature value)'),
];
