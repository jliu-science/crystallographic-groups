# Provenance & Third-Party Data Record

This record documents the upstream datasets, quotations, third-party packages, and self-authored models shipped in **Crystallographic Groups**.

---

## 1. Space-Group Table (`src/crystallography/spaceGroups230.ts`)

- **Upstream dataset**: `spglib/database/spg.csv`
- **Pinned commit**: `036dd9b270b38890ea1b23b848a1aad3cc3f5ac3` (`https://github.com/spglib/spglib/blob/036dd9b270b38890ea1b23b848a1aad3cc3f5ac3/database/spg.csv`)
- **Licence**: **BSD-3-Clause** (`Copyright (c) 2024, Spglib team`). Full verbatim copyright notice, all three conditions, and disclaimer are recorded in [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) and embedded verbatim inside the standalone [`index.html`](index.html) (`<script type="text/plain" id="third-party-notices">`) via [`scripts/make-standalone.mjs`](scripts/make-standalone.mjs).
- **Exact field-by-field mapping in [`src/crystallography/spaceGroups230.ts`](src/crystallography/spaceGroups230.ts)**:
  - `number` (tuple index `0`): IT space-group number (`1–230`), matched against `spg.csv` column 5 (`col[4]`).
  - `_hallNumber` (tuple index `4`): Spglib Hall serial (`1–530`), verbatim from `spg.csv` column 1 (`col[0]`).
  - `hall` (tuple index `5`): Hall symbol string, verbatim from `spg.csv` column 7 (`col[6]`).
  - Self-authored project metadata fields (not copied from Spglib or *International Tables*): `hmShort`, `hmPretty`, `schoenflies`, `bravais`, `pointGroup`, `isSymmorphic`, `enantiomorphPartner`, `example`.
- **Setting-selection rule** (selecting 230 canonical rows out of 530 in `spg.csv`):
  1. Monoclinic (3–15): unique axis `b`, cell choice `1`.
  2. Orthorhombic (16–74): standard `abc` reference setting matching standard short H–M symbol (`Pnma`, `Cmce`, `Cmme`, `Ccce`, `Aem2`, `Aea2`, etc.).
  3. Rhombohedral `R` groups (146, 148, 155, 160, 161, 166, 167): hexagonal axes (`:H`).
  4. Centrosymmetric two-origin groups (24 groups: 48, 50, 59, 68, 70, 85, 86, 88, 125, 126, 129, 130, 133, 134, 137, 138, 141, 142, 201, 203, 222, 224, 227, 228): Origin Choice 2 (inversion centre at origin, leading `-` in Hall symbol).
- **Compatibility note**: [`src/crystallography/symmetryEngine.ts`](src/crystallography/symmetryEngine.ts) supports Spglib's `=` alias alongside `"` for 2-fold diagonal axes in trigonal Hall symbols (`P 3 2=`, etc.). Automated provenance tests ([`tests/provenance.test.mjs`](tests/provenance.test.mjs)) expand all 230 Hall symbols cleanly and confirm exact Seitz group orders (`1–192`).

---

## 2. Atomic Scattering & Anomalous Dispersion (`src/crystallography/scattering.ts`)

- **Removal of Vol. C data**: All prior Cromer–Mann coefficients and dispersion tables referencing *International Tables for Crystallography*, Vol. C, along with `Cu Kα` and `Mo Kα` labels, were removed because IUCr Terms of Use reserve copyright and do not permit open redistribution of Vol. C tables.
- **Replacement**: Self-authored analytical teaching approximation (`ELEMENTS`, `f0(el, s)`, `anomalous(el, preset)`) with two uncalibrated synthetic presets: `'strong'` (`Strong f″`) and `'weak'` (`Weak f″`).
- **UI & bundle labelling**:
  - Labelled `Strong f″` / `Weak f″` and `Illustrative f″ (synthetic)` in [`src/components/RealSpace.tsx`](src/components/RealSpace.tsx), `spot area ∝ |F|² (illustrative scattering)` in [`src/pages/LabPage.tsx`](src/pages/LabPage.tsx), `illustrative synthetic scattering` + `(synthetic model)` on numerical intensity readouts in [`src/components/ReciprocalLayer.tsx`](src/components/ReciprocalLayer.tsx), and `Anomalous (illustrative)` + `illustrative synthetic intensities` in [`src/pages/SymmetryLayers.tsx`](src/pages/SymmetryLayers.tsx).
  - Automated checks in [`tests/provenance.test.mjs`](tests/provenance.test.mjs) confirm zero occurrences of the removed Vol. C tokens in `src/` and in the generated standalone [`index.html`](index.html).

---

## 3. Seven IUCr Online Dictionary Quotations (`src/pages/defs.tsx`, `src/pages/BackgroundPage.tsx`, `README.md`)

- **Source & licence**: IUCr Online Dictionary of Crystallography (`https://dictionary.iucr.org/Online_Dictionary_of_Crystallography:About`), licensed under **Creative Commons Attribution 4.0 International (`https://creativecommons.org/licenses/by/4.0/`)**. No entry-specific licence exceptions were found on the six referenced entries.

| UI ID | Entry & URL | Edit marking |
|---|---|---|
| `lattice` | `Bravais lattice` — `https://dictionary.iucr.org/Bravais_lattice` | Verbatim |
| `H` | `Point symmetry` — `https://dictionary.iucr.org/Point_symmetry` *(corrected from `Holohedry`)* | `[…]` marks omitted parenthetical `(symmetry operations, isometries)`; explicit `editNote` rendered |
| `G` | `Space group` — `https://dictionary.iucr.org/Space_group` | Verbatim |
| `P` | `Point group` — `https://dictionary.iucr.org/Point_group` | Verbatim |
| `L` | `Laue class` — `https://dictionary.iucr.org/Laue_class` | Verbatim |
| `ano` | `Friedel's law` — `https://dictionary.iucr.org/Friedel's_law` | `[Friedel’s law]` replaces `This`; explicit `editNote` rendered |
| `int` | `Friedel's law` — `https://dictionary.iucr.org/Friedel's_law` | Verbatim |

---

## 4. Independently Drawn Graphics, Bundled Libraries & Runtime Privacy

- **Independently drawn graphics** ([`src/components/ItaGlyph.tsx`](src/components/ItaGlyph.tsx) & [`src/pages/ElementsPage.tsx`](src/pages/ElementsPage.tsx)): All 26 crystallographic symmetry-element SVG symbols and the crystallographic restriction tiling diagram are procedural vector graphics drawn from standard crystallographic notation; the UI caption reads `Independently drawn schematic symbols (standard crystallographic notation)`.
- **Third-party libraries & fonts**: React / React DOM / scheduler (`19.3.1` / `0.28.0`, MIT), three.js (`0.173.0`, MIT, `Copyright © 2010-2025 three.js authors`), Inter (`5.3.1`, SIL OFL 1.1), Newsreader (`5.3.1`, SIL OFL 1.1), and IBM Plex Mono (`5.3.2`, SIL OFL 1.1) — full texts reproduced in [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) and embedded inside standalone [`index.html`](index.html).
- **Analytics script in standalone build**: [`scripts/make-standalone.mjs`](scripts/make-standalone.mjs) injects the cookieless GoatCounter script tag (`gc.zgo.at/count.js`) into the generated [`index.html`](index.html). All crystallographic symmetry and diffraction calculations run strictly in browser memory and never transmit data to any external endpoint.
