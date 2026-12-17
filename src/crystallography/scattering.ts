/**
 * Self-authored analytical teaching approximation for atomic X-ray scattering
 * factors f0(s) and synthetic resonant (anomalous) dispersion terms (f′, f″).
 *
 * Provenance:
 * Original teaching model authored for educational visualisations. Contains NO
 * Cromer–Mann coefficients or anomalous dispersion tables from International
 * Tables for Crystallography, Vol. C. Dispersion presets ('strong' / 'weak') are NOT
 * calibrated for Cu Kα, Mo Kα, or any specific experimental anode wavelength;
 * they exist solely to illustrate qualitatively how non-zero f″ breaks Friedel's
 * law in non-centrosymmetric crystals. Do not use for quantitative refinement.
 */
export type ElementSym = 'C' | 'N' | 'O' | 'S' | 'Cl' | 'Cu' | 'Br';
export type DispersionPreset = 'strong' | 'weak';

export const SCATTERING_MODEL_NOTE =
  'Illustrative synthetic teaching approximation (uncalibrated; not International Tables Vol. C data)';

interface ElTeachingData {
  Z: number;
  /** Effective screening width parameter (Å) for the two-Gaussian teaching model. */
  width: number;
  /** Uncalibrated synthetic [f′, f″] presets for qualitative Friedel-pair illustration. */
  strong: [number, number];
  weak: [number, number];
}

/**
 * Pure analytical teaching estimate for qualitative [f′, f″] behaviour:
 * - Scales smoothly with Z² to show heavier atoms giving stronger Friedel-pair
 *   splitting in non-centrosymmetric crystals under a 'strong' vs 'weak' preset.
 */
function teachingDispersion(Z: number, preset: DispersionPreset): [number, number] {
  if (preset === 'strong') {
    const fpp = 0.0020 * Z * Z;
    const fp = -0.025 * Z;
    return [Number(fp.toFixed(2)), Number(fpp.toFixed(2))];
  }
  const fpp = 0.0007 * Z * Z;
  const fp = 0.0004 * Z * Z;
  return [Number(fp.toFixed(2)), Number(fpp.toFixed(2))];
}

function makeEl(Z: number, width: number): ElTeachingData {
  return { Z, width, strong: teachingDispersion(Z, 'strong'), weak: teachingDispersion(Z, 'weak') };
}

export const ELEMENTS: Record<ElementSym, ElTeachingData> = {
  C:  makeEl(6,  1.55),
  N:  makeEl(7,  1.45),
  O:  makeEl(8,  1.36),
  S:  makeEl(16, 1.50),
  Cl: makeEl(17, 1.44),
  Cu: makeEl(29, 1.38),
  Br: makeEl(35, 1.42),
};
export const ELEMENT_LIST = Object.keys(ELEMENTS) as ElementSym[];

/**
 * Teaching approximation to the atomic form factor at s = sinθ / λ (Å⁻¹).
 * Satisfies f0(0) = Z and decays smoothly with s using a two-Gaussian envelope.
 */
export function f0(el: ElementSym, s: number): number {
  const { Z, width } = ELEMENTS[el];
  const u = (width * s) * (width * s);
  return Z * (0.38 * Math.exp(-1.8 * u) + 0.62 * Math.exp(-11.5 * u));
}

/** Illustrative uncalibrated dispersion terms [f′, f″] for the selected synthetic preset. */
export function anomalous(el: ElementSym, preset: DispersionPreset): [number, number] {
  return ELEMENTS[el][preset];
}

/** Isotropic displacement parameter used for illustrative intensities (Å²). */
export const B_ISO = 1.5;
