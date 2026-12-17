# Lattice, Laue, point and space groups

[![DOI](https://zenodo.org/badge/DOI/10.5281/zenodo.25011478.svg)](https://doi.org/10.5281/zenodo.25011478)

An interactive teaching simulator for the four symmetry groups that matter when you collect and process single-crystal diffraction data. Short quoted definitions are reproduced from the IUCr Online Dictionary of Crystallography ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)); standard crystallographic conventions follow *International Tables for Crystallography* Vol. A (cited as a reference work, with all explanatory text, teaching scattering approximations, and procedural symmetry graphics independently authored).

Double-click `index.html`: a single self-contained file, no server needed, runs offline.

## Pages

| Route | Page | What it shows |
|---|---|---|
| `#/symmetry` | **Symmetry** | Equivalent reflections on reciprocal-lattice layer photos (hk0, h0l, 0kl) under the point, Laue and lattice group. |
| `#/lab` | **Diffraction lab** | Build a crystal (lattice + basis), read its diffraction layers, with systematic absences and anomalous scattering. |
| `#/strategy` | **Strategy** | Goniometer runs, the Ewald sphere, and data completeness counted in the lattice, Laue and point group (cf. CrysAlisPro *Make strategy*: lattice group vs Laue group). |
| `#/atlas` | **Space groups** | All 230 space-group types. Pick one and every simulator follows. |
| `#/idea` | **Background** | How the four groups relate, IUCr definitions, stereograms (the text below). |

Add `?sg=14` to any route to open a given space group.

## Background: from the crystal to the diffraction pattern

A crystal is a **lattice + basis**. The basis (the atoms inside one cell) can only remove symmetry that the lattice offers. Four groups follow from that, and each one shows up in a different part of the diffraction pattern.

### How the four groups relate

| Real space | Group | Obtained by | Seen in the diffraction pattern as |
|---|---|---|---|
| Lattice alone | **H, lattice group** (holohedry) | symmetry of the grid alone | **Spot positions**: the reciprocal lattice, symmetry H |
| Lattice + basis | **G, space group** | translations + rotations, mirrors, screws, glides | **Systematic absences**: F(hkl) = 0 from centring, screw axes, glide planes |
| | **P, point group** | drop the translations (G / T): screw → rotation, glide → mirror | **Anomalous intensities**: I(hkl) ≠ I(h̄k̄l̄), symmetry P |
| | **L, Laue group** | add 1̄ (Friedel's law) | **Intensities** (normal case): I(hkl) = I(h̄k̄l̄), symmetry L |

The point groups nest as **H ⊇ L ⊇ P**, and P ≅ G / T.

Example, P4₁ (No. 76): H = 4/mmm (order 16), L = 4/m (order 8), P = 4 (order 4), G = P4₁ (4 operations per conventional cell).

### Definitions

**Lattice group** (point group of the lattice, holohedry)

> "The point symmetry, or point group, of a lattice is the group of linear mappings […] that map the vector lattice L onto itself." ([IUCr Online Dictionary: Point symmetry](https://dictionary.iucr.org/Point_symmetry) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); edited: parenthetical omitted)

"Lattice group" is not itself an IUCr term; the dictionary calls it the point group of the lattice; its geometric class is a holohedry. There are 7: 1̄, 2/m, mmm, 3̄m, 4/mmm, 6/mmm, m3̄m. It depends only on the lattice (its metric and centring type: on hexagonal axes hP and hR share the same cell and are told apart by the −h+k+l = 3n condition), not on the atoms. Indexing gives an apparent lattice group; a pseudo-symmetric cell (β ≈ 90°, say) is only confirmed by the intensities (Rint). A crystal whose point group equals the lattice group is called holohedral.

**Space group**

> "The symmetry group of a three-dimensional crystal pattern is called its space group." ([IUCr Online Dictionary: Space group](https://dictionary.iucr.org/Space_group) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

It contains all lattice translations T plus every operation that maps the whole crystal onto itself, including screw axes and glide planes, whose translation parts are fractions of a lattice vector. T is a normal subgroup and G/T is isomorphic to the point group. There are 230 types.

**Point group** (crystal class)

> "A point group is a group of symmetry operations all of which leave at least one point unmoved." ([IUCr Online Dictionary: Point group](https://dictionary.iucr.org/Point_group) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

Obtained from the space group by dropping all translation parts: a 2₁ screw becomes a 2-fold rotation, a c-glide becomes a mirror. There are 32 crystallographic point groups. It decides morphology and physical properties (piezoelectricity, optical activity, polarity).

**Laue class**

> "The Laue classes are eleven geometric crystal classes containing centrosymmetric crystallographic types of point groups and their subgroups." ([IUCr Online Dictionary: Laue class](https://dictionary.iucr.org/Laue_class) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/))

The point group with an inversion centre added. Because of Friedel's law, this is the symmetry the intensities show, so it is the group you normally merge data in (and the group CrysAlisPro reports Rint for). When anomalous differences are needed (absolute structure, SAD phasing), keep Friedel mates separate during merging. There are 11.

### Same direction, three groups

One general direction and all its copies (stereographic projection down c), for P4₁:

- **Point group P = 4**: 4 equivalent directions, related by the crystal itself.
- **Laue group L = 4/m**: 8 equivalent directions. P plus inversion: guaranteed equal intensity.
- **Lattice group H = 4/mmm**: 16 equivalent directions. Same |d*| and spot geometry, not necessarily the same intensity.

### At the diffractometer: CrysAlisPro "Make strategy"

"Lattice group" plans the run with H; "Laue group" plans it with L. For P4₁, H = 4/mmm has 16 equivalents and L = 4/m has 8. When H is larger than L, a lattice-group strategy assumes equivalences that the intensities do not have and ends up incomplete. The Strategy page shows this directly: completeness can reach 100 % in H while L is still incomplete.

### Worked examples

| Space group | Case | What happens |
|---|---|---|
| **P4₁** | All three differ | The tetragonal lattice has symmetry 4/mmm (order 16), so the spots sit on a square grid. The chiral basis keeps only the 4-fold axis: point group 4 (order 4). Friedel adds 1̄, so intensities show 4/m (order 8): I(210) ≠ I(120) even though both spots are the same distance from the origin. The 4₁ screw leaves 00l absent unless l = 4n. |
| **P2₁/c** | All three equal | Point group, Laue group and lattice group are all 2/m. Intensity symmetry cannot tell the monoclinic P groups (P2, P2₁, Pm, Pc, P2/m, P2₁/m, P2/c, P2₁/c) apart; the systematic absences narrow them down: 0k0 with k odd (2₁ screw) and h0l with l odd (c-glide). |
| **Pa3̄** | Laue below lattice | Cubic lattice, m3̄m (order 48). The basis removes the 4-fold axes, leaving Laue group m3̄ (order 24). Spot positions look fully cubic, but I(hk0) ≠ I(kh0). Planning a strategy in m3̄m would assume twice as many equivalents as really exist. |
| **P3₂21** | Trigonal on a hexagonal lattice | α-quartz is trigonal, but its lattice is hexagonal primitive (hP), symmetry 6/mmm (order 24). Point group 32 (order 6), Laue group 3̄m1 (order 12). Lattice group and Laue group differ by a factor of 2. |
| **R3̄** | Rhombohedral lattice | The rhombohedral lattice has symmetry 3̄m (order 12), with the centring condition −h+k+l = 3n in hexagonal axes. The basis lowers the Laue group to 3̄ (order 6). |
| **P4mm** | Friedel hides polarity | Polar point group 4mm, no centre of symmetry. Without anomalous scattering the pattern shows 4/mmm, identical to P4/mmm. Switch on anomalous scattering to see I(hkl) ≠ I(h̄k̄l̄) in the h0l layer. |

## Develop

React + Vite + TypeScript + three.js.

```powershell
npm.cmd install
npm.cmd run dev     # live reload (serves dev.html)
npm.cmd run build   # rebuilds the standalone index.html and dist/index.html
```

`src/crystallography/` is the symmetry engine (all 230 space groups generated from Hall symbols). `src/components/` and `src/pages/` hold the UI.

## References

- IUCr Online Dictionary of Crystallography, https://dictionary.iucr.org
- *International Tables for Crystallography*, Vol. A, 6th ed. (2016).

## Licence

Code: [MIT](LICENSE). Texts and figures: [CC BY 4.0](CONTENT-LICENSE.md). Seven short quotations from the IUCr Online Dictionary of Crystallography carry their own [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) attribution with edits marked; space-group Hall symbols come from Spglib (`BSD-3-Clause`). No tables or figures from *International Tables* or CCDC/CSD are redistributed. Bundled libraries, fonts, and Spglib notices appear in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md) and [PROVENANCE.md](PROVENANCE.md).

© 2026 J. Liu
