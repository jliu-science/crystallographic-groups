/**
 * Real X-ray scattering factors for a handful of common elements.
 * f0(s) from the Cromer–Mann fit (International Tables for Crystallography Vol. C, Table 6.1.1.4),
 * s = sinθ/λ in Å⁻¹. Anomalous terms f′, f″ for Cu Kα and Mo Kα (ITC Vol. C, Table 4.2.6.8).
 */
export type ElementSym = 'C' | 'N' | 'O' | 'S' | 'Cl' | 'Cu' | 'Br';
export type Radiation = 'Cu' | 'Mo';

interface ElData { Z: number; a: [number, number, number, number]; b: [number, number, number, number]; c: number; Cu: [number, number]; Mo: [number, number] }

export const ELEMENTS: Record<ElementSym, ElData> = {
  C: { Z: 6, a: [2.31, 1.02, 1.5886, 0.865], b: [20.8439, 10.2075, 0.5687, 51.6512], c: 0.2156, Cu: [0.018, 0.009], Mo: [0.002, 0.002] },
  N: { Z: 7, a: [12.2126, 3.1322, 2.0125, 1.1663], b: [0.0057, 9.8933, 28.9975, 0.5826], c: -11.529, Cu: [0.031, 0.018], Mo: [0.004, 0.003] },
  O: { Z: 8, a: [3.0485, 2.2868, 1.5463, 0.867], b: [13.2771, 5.7011, 0.3239, 32.9089], c: 0.2508, Cu: [0.049, 0.032], Mo: [0.008, 0.006] },
  S: { Z: 16, a: [6.9053, 5.2034, 1.4379, 1.5863], b: [1.4679, 22.2151, 0.2536, 56.172], c: 0.8669, Cu: [0.333, 0.557], Mo: [0.11, 0.124] },
  Cl: { Z: 17, a: [11.4604, 7.1964, 6.2556, 1.6455], b: [0.0104, 1.1662, 18.5194, 47.7784], c: -9.5574, Cu: [0.364, 0.702], Mo: [0.132, 0.159] },
  Cu: { Z: 29, a: [13.338, 7.1676, 5.6158, 1.6735], b: [3.5828, 0.247, 11.3966, 64.8126], c: 1.191, Cu: [-1.965, 0.589], Mo: [0.263, 1.266] },
  Br: { Z: 35, a: [17.1789, 5.2358, 5.6377, 3.9851], b: [2.1723, 16.5796, 0.2609, 41.4328], c: 2.9557, Cu: [-0.767, 1.283], Mo: [-0.29, 2.459] },
};
export const ELEMENT_LIST = Object.keys(ELEMENTS) as ElementSym[];

/** Atomic scattering factor at s = sinθ/λ (Å⁻¹). */
export function f0(el: ElementSym, s: number): number {
  const d = ELEMENTS[el];
  const s2 = s * s;
  return d.a[0] * Math.exp(-d.b[0] * s2) + d.a[1] * Math.exp(-d.b[1] * s2) + d.a[2] * Math.exp(-d.b[2] * s2) + d.a[3] * Math.exp(-d.b[3] * s2) + d.c;
}

/** [f′, f″] for the given radiation. */
export function anomalous(el: ElementSym, rad: Radiation): [number, number] {
  return ELEMENTS[el][rad];
}

/** Isotropic displacement parameter used for all atoms (Å²). */
export const B_ISO = 1.5;
