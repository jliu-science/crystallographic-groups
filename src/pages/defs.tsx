import React from 'react';
import { ob, Ob, obs } from '../lib/ob.tsx';
import type { GroupModel } from '../lib/model.ts';
import type { NodeId } from '../components/RelationsMap.tsx';

export function CrysAlisNote({ m }: { m: GroupModel }) {
  const ratio = m.H.length / m.L.length;
  return (
    <div className="note" style={{ marginTop: 12 }}>
      <b>CrysAlisPro · Make strategy.</b> “Lattice group” plans the run with{' '}
      <b className="mono c-lat">H = {obs(m.holoPretty)}</b> ({m.H.length} equivalents); “Laue group” plans it with{' '}
      <b className="mono c-laue">L = {obs(m.lauePretty)}</b> ({m.L.length}).{' '}
      {ratio > 1
        ? `For this space group H is ${ratio}× larger than L, so a lattice-group strategy assumes equivalences that the intensities do not have and ends up incomplete. See the Strategy tab.`
        : 'For this space group the two are the same, so both settings give the same strategy.'}
    </div>
  );
}

export const DEFS: Record<NodeId, { title: string; color: string; quote?: string; src?: [string, string]; editNote?: string; body: (m: GroupModel) => React.ReactNode }> = {
  lattice: {
    title: 'Lattice',
    color: 'var(--lat)',
    quote: 'All vector lattices whose matrix groups belong to the same Bravais arithmetic class correspond to the same Bravais type of lattice.',
    src: ['Bravais lattice', 'https://dictionary.iucr.org/Bravais_lattice'],
    body: (m) => <>The lattice is the set of translations that repeat the crystal. There are 14 Bravais types. This crystal uses <b className="mono">{m.sg.bravais}</b> ({m.bravaisName}). Cell finding in CrysAlisPro determines the lattice before anything is known about the atoms.</>,
  },
  basis: {
    title: 'Basis (motif)',
    color: 'var(--ink)',
    body: () => <>The atoms placed at every lattice point. The basis is what lowers the symmetry: if the atoms are less symmetric than the lattice, operations of the lattice are lost. The basis never adds symmetry, so the point group is always contained in the lattice group.</>,
  },
  H: {
    title: 'Lattice group (point group of the lattice, holohedry)',
    color: 'var(--lat)',
    quote: 'The point symmetry, or point group, of a lattice is the group of linear mappings […] that map the vector lattice L onto itself.',
    src: ['Point symmetry', 'https://dictionary.iucr.org/Point_symmetry'],
    editNote: 'edited: parenthetical “(symmetry operations, isometries)” omitted',
    body: (m) => <>“Lattice group” is not itself an IUCr term; the dictionary calls it the point group of the lattice; its geometric class is a <i>holohedry</i>. There are 7: 1̄, 2/m, mmm, 3̄m, 4/mmm, 6/mmm, m3̄m. It depends only on the lattice (its metric and centring type: on hexagonal axes hP and hR share the same cell and are told apart by the −h+k+l = 3n condition), not on the atoms. Indexing gives an apparent lattice group; a pseudo-symmetric cell (β ≈ 90°, say) is only confirmed by the intensities (Rint). Here it is <b className="mono c-lat">{m.holoPretty}</b>. A crystal whose point group equals the lattice group is called holohedral.</>,
  },
  G: {
    title: 'Space group',
    color: 'var(--sg)',
    quote: 'The symmetry group of a three-dimensional crystal pattern is called its space group.',
    src: ['Space group', 'https://dictionary.iucr.org/Space_group'],
    body: (m) => <>It contains all lattice translations T plus every operation that maps the whole crystal onto itself, including screw axes and glide planes, whose translation parts are fractions of a lattice vector. T is a normal subgroup and G/T is isomorphic to the point group. There are 230 types. Here: <b className="mono c-sg">{m.sg.hmPretty}</b>, {m.ops.length} operations per conventional cell.</>,
  },
  P: {
    title: 'Point group (crystal class)',
    color: 'var(--pt)',
    quote: 'A point group is a group of symmetry operations all of which leave at least one point unmoved.',
    src: ['Point group', 'https://dictionary.iucr.org/Point_group'],
    body: (m) => <>Obtained from the space group by dropping all translation parts: a 2₁ screw becomes a 2-fold rotation, a c-glide becomes a mirror. There are 32 crystallographic point groups. It decides morphology and physical properties (piezoelectricity, optical activity, polarity). Here: <b className="mono c-pt">{m.pgPretty}</b>, which is {m.isCentro ? 'centrosymmetric' : 'non-centrosymmetric'}.</>,
  },
  L: {
    title: 'Laue class',
    color: 'var(--laue)',
    quote: 'The Laue classes are eleven geometric crystal classes containing centrosymmetric crystallographic types of point groups and their subgroups.',
    src: ['Laue class', 'https://dictionary.iucr.org/Laue_class'],
    body: (m) => <>The point group with an inversion centre added. Because of Friedel’s law, this is the symmetry the intensities show, so it is the group you normally merge data in (and the group CrysAlisPro reports Rint for). When anomalous differences are needed (absolute structure, SAD phasing), keep Friedel mates separate during merging. There are 11. Here: <b className="mono c-laue">{m.lauePretty}</b>{m.L.length < m.H.length ? <>, lower than the lattice group {m.holoPretty}</> : <>, equal to the lattice group</>}.</>,
  },
  pos: {
    title: 'Spot positions',
    color: 'var(--lat)',
    body: (m) => <>Where spots appear is fixed by the reciprocal lattice alone, so the pattern of positions always has the full lattice symmetry <b className="mono c-lat">{m.holoPretty}</b>, whatever the atoms do. This is why a cell can look tetragonal or cubic even when the structure is not.</>,
  },
  abs: {
    title: 'Systematic absences',
    color: 'var(--sg)',
    body: () => <>Operations with a translation part make whole classes of reflections vanish: centring (all hkl), glide planes (one zone), screw axes (one row). Absences are the main route from the Laue group to the space group (intensity statistics and anomalous differences help decide whether there is an inversion centre), and together they give the diffraction (extinction) symbol, which often leaves several candidate space groups.</>,
  },
  ano: {
    title: 'Intensities with anomalous scattering',
    color: 'var(--pt)',
    quote: '[Friedel’s law] is true either if the crystal is centrosymmetric or if no resonant scattering is present.',
    src: ["Friedel's law", "https://dictionary.iucr.org/Friedel's_law"],
    editNote: 'edited: “[Friedel’s law]” replaces “This”',
    body: (m) => <>With resonant scattering, I(hkl) and I(h̄k̄l̄) can differ in a non-centrosymmetric crystal. The intensities then show the point group <b className="mono c-pt">{m.pgPretty}</b>, which is what makes absolute structure (Flack parameter) possible.</>,
  },
  int: {
    title: 'Intensities (Friedel’s law)',
    color: 'var(--laue)',
    quote: 'The apparent symmetry of the crystal is then one of the eleven Laue classes.',
    src: ["Friedel's law", "https://dictionary.iucr.org/Friedel's_law"],
    body: (m) => <>Without anomalous scattering, I(hkl) = I(h̄k̄l̄), which adds an inversion centre to whatever the crystal has. The intensity pattern therefore shows the Laue group <b className="mono c-laue">{m.lauePretty}</b>, and the symmetry of the pattern cannot tell whether the crystal is centrosymmetric; only intensity statistics (|E| distribution) give a hint.</>,
  },
};

export function Definition({ id, m }: { id: NodeId; m: GroupModel }) {
  const d = DEFS[id];
  return (
    <div className="card" style={{ borderLeft: `3px solid ${d.color}` }}>
      <h2 style={{ color: d.color, marginBottom: 8 }}>{d.title}</h2>
      {d.quote && (
        <p style={{ fontSize: 13.5, fontStyle: 'italic', color: 'var(--ink)', marginBottom: 8 }}>
          “{d.quote}”{' '}
          {d.src && (
            <span style={{ fontStyle: 'normal', fontSize: 12, color: 'var(--muted)' }}>
              <a href={d.src[1]} target="_blank" rel="noreferrer">
                IUCr Online Dictionary of Crystallography: {d.src[0]} ↗
              </a>
              {' · '}
              <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">
                CC BY 4.0
              </a>
              {d.editNote ? ` (${d.editNote})` : ''}
            </span>
          )}
        </p>
      )}
      <p className="ink2" style={{ fontSize: 13.5 }}><Ob>{d.body(m)}</Ob></p>
    </div>
  );
}
