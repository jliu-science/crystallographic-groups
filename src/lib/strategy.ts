import * as THREE from 'three';
import { computeReciprocalOrbit, diagnoseExtinction } from '../crystallography/symmetryEngine.ts';
import type { Matrix3x3, Vec3 } from '../crystallography/types.ts';
import type { GroupModel } from './model.ts';

export interface Run {
  id: number;
  axis: 'omega' | 'phi';
  start: number;
  end: number;
  omega: number; // used when axis = phi
  chi: number;
  phi: number; // used when axis = omega
  det2t: number; // detector arm 2θ
}

export const DET_HALF_W = 45; // detector half-width (deg, in-plane)
export const DET_HALF_H = 38; // detector half-height (deg, out of plane)
const TW = Math.tan(DET_HALF_W * Math.PI / 180), TH = Math.tan(DET_HALF_H * Math.PI / 180);
/** Flat detector panel, normal along the arm at 2θ = det2t in the horizontal plane: true if the diffracted ray (kx,ky,kz)
 *  hits it. The 2D detector frame on the page projects rays the same way, so counting and drawing agree. */
export function onDetector(kx: number, ky: number, kz: number, det2t: number) {
  const a = det2t * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const len = Math.hypot(kx, ky, kz); if (len < 1e-12) return false;
  const cn = (kx * ca + ky * sa) / len; if (cn <= 0.05) return false;
  const u = ((-kx * sa + ky * ca) / len) / cn / TW, v = (kz / len) / cn / TH;
  return Math.abs(u) <= 1 && Math.abs(v) <= 1;
}

const D2R = Math.PI / 180;

export function rotZ(a: number) {
  return new THREE.Matrix3().set(Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1);
}
export function rotX(a: number) {
  return new THREE.Matrix3().set(1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a));
}

/** Goniometer matrix R = Rz(ω) · Rx(χ) · Rz(φ). Lab frame: beam along +x, ω axis = z (vertical). */
export function gonio(omega: number, chi: number, phi: number) {
  return rotZ(omega * D2R).multiply(rotX(chi * D2R)).multiply(rotZ(phi * D2R));
}

export function randomOrientation(seed: number) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const q = new THREE.Quaternion(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
  return new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q));
}

export interface Refl {
  h: Vec3;
  g0: THREE.Vector3; // U·B·h (crystal at zero goniometer angles), Å⁻¹
  ids: Record<'P' | 'L' | 'H', string>;
}

function orbitId(M: Matrix3x3[], h: Vec3) {
  let best = '';
  for (const o of computeReciprocalOrbit(M, h)) {
    const k = `${o[0]},${o[1]},${o[2]}`;
    if (!best || k < best) best = k;
  }
  return best;
}

export function buildReflections(m: GroupModel, dmin: number, U: THREE.Matrix3): Refl[] {
  const qmax = 1 / dmin;
  const out: Refl[] = [];
  // |h| = |g·a| ≤ |g|·|a|, so the index range along each axis follows from the direct-cell edge lengths
  const as = new THREE.Vector3(...m.basis.hklToRecipCart([1, 0, 0]));
  const bs = new THREE.Vector3(...m.basis.hklToRecipCart([0, 1, 0]));
  const cs = new THREE.Vector3(...m.basis.hklToRecipCart([0, 0, 1]));
  const Vs = as.dot(bs.clone().cross(cs));
  const edge = (u: THREE.Vector3, v: THREE.Vector3) => u.clone().cross(v).length() / Math.abs(Vs);
  const nh = Math.ceil(qmax * edge(bs, cs)), nk = Math.ceil(qmax * edge(cs, as)), nl = Math.ceil(qmax * edge(as, bs));
  for (let h = -nh; h <= nh; h++) for (let k = -nk; k <= nk; k++) for (let l = -nl; l <= nl; l++) {
    if (!h && !k && !l) continue;
    const hkl: Vec3 = [h, k, l];
    const q = m.basis.hklToRecipCart(hkl);
    if (Math.hypot(...q) > qmax) continue;
    if (diagnoseExtinction(m.ops, hkl).kind !== 'none') continue;
    out.push({
      h: hkl,
      g0: new THREE.Vector3(...q).applyMatrix3(U),
      ids: { P: orbitId(m.P, hkl), L: orbitId(m.L, hkl), H: orbitId(m.H, hkl) },
    });
  }
  return out;
}

function inRange(a: number, start: number, end: number) {
  // angles in degrees; range length <= 360
  const len = end - start;
  let d = (a - start) % 360;
  if (d < 0) d += 360;
  return d <= len + 1e-9;
}

/** Number of times each reflection is recorded by a run (0, 1 or 2). */
export function measure(refl: Refl[], run: Run, lambda: number): Uint8Array {
  const res = new Uint8Array(refl.length);
  const k0 = 1 / lambda;
  // g_lab(θ) = M · Rz(θ) · v
  const M = run.axis === 'omega' ? new THREE.Matrix3() : rotZ(run.omega * D2R).multiply(rotX(run.chi * D2R));
  const pre = run.axis === 'omega' ? rotX(run.chi * D2R).multiply(rotZ(run.phi * D2R)) : new THREE.Matrix3();
  const e = M.elements; // column-major
  const mx0 = e[0], mx1 = e[3], mx2 = e[6];
  const v = new THREE.Vector3();
  const g = new THREE.Vector3();
  const R = new THREE.Matrix3();
  for (let i = 0; i < refl.length; i++) {
    v.copy(refl[i].g0).applyMatrix3(pre);
    const g2 = v.lengthSq();
    const D = -lambda * g2 / 2 - mx2 * v.z;
    const A = mx0 * v.x + mx1 * v.y;
    const B = -mx0 * v.y + mx1 * v.x;
    const r = Math.hypot(A, B);
    if (r < 1e-12 || Math.abs(D) > r) continue;
    const base = Math.atan2(B, A);
    const d = Math.acos(D / r);
    let count = 0;
    for (const th of [base + d, base - d]) {
      const deg = th / D2R;
      if (!inRange(deg, run.start, run.end)) continue;
      // diffracted direction
      R.copy(M).multiply(rotZ(th));
      g.copy(v).applyMatrix3(R);
      const kx = g.x + k0, ky = g.y, kz = g.z;
      if (onDetector(kx, ky, kz, run.det2t)) count++;
    }
    res[i] = count;
  }
  return res;
}

export function completeness(refl: Refl[], counts: Uint16Array, g: 'P' | 'L' | 'H') {
  const all = new Set<string>();
  const got = new Set<string>();
  let meas = 0;
  for (let i = 0; i < refl.length; i++) {
    all.add(refl[i].ids[g]);
    if (counts[i] > 0) { got.add(refl[i].ids[g]); meas += counts[i]; }
  }
  return { c: all.size ? got.size / all.size : 0, unique: all.size, got: got.size, redundancy: got.size ? meas / got.size : 0, gotSet: got };
}


// Presets chosen by raw coverage of the reciprocal sphere (P1, Cu Kα, d_min = 1 Å, detector ±45°):
// one 180° ω run ≈ 1/4, one 360° φ run ≈ 1/2, two ω runs at χ = 45° ≈ 1/2, three φ runs at χ = 0, ±55° ≈ 0.9.
// The detector arm follows 2θmax: 75° when 2θmax is large (Cu, 1 Å), lower for Mo or a coarse d_min so the low-angle
// data are not missed (red team 2026-12-07: a fixed 75° left Mo full-sphere runs at ~60 %).
export function presetDet(lambda: number, dmin: number) {
  const s = lambda / (2 * dmin);
  const tmax = s >= 1 ? 180 : 2 * Math.asin(s) / D2R;
  return tmax >= 100 ? 75 : Math.max(0, Math.min(75, Math.round(tmax - 40)));
}
const wRun = (phi: number, det: number, chi = 0): Omit<Run, 'id'> => ({ axis: 'omega', start: Math.round(det / 2) - 90, end: Math.round(det / 2) + 90, omega: 0, chi, phi, det2t: det });
const pRun = (chi: number, det: number): Omit<Run, 'id'> => ({ axis: 'phi', start: 0, end: 360, omega: Math.round(det / 2), chi, phi: 0, det2t: det });

/** What the page opens with: one ω run with the detector arm at 2θ = 75°. */
export const START_RUNS: Omit<Run, 'id'>[] = [wRun(0, 75)];

export function presets(lambda = 1.5418, dmin = 1): Record<string, { label: string; note: string; runs: Omit<Run, 'id'>[] }> {
  const d = presetDet(lambda, dmin);
  return {
    omega: { label: 'ω only · 1 run', note: 'one 180° ω scan at χ = 0°: about a quarter of the sphere', runs: [wRun(0, d)] },
    phi: { label: 'φ only · 1 run', note: 'one 360° φ scan: about half of the sphere', runs: [pRun(0, d)] },
    quarter: { label: '¼ sphere', note: '1 ω run (180°) at χ = 45°', runs: [wRun(0, d, 45)] },
    half: { label: '½ sphere', note: '2 ω runs at χ = 45°, φ = 0° and 180°', runs: [wRun(0, d, 45), wRun(180, d, 45)] },
    full: { label: 'Full-sphere strategy', note: '3 φ runs, χ = 0°, −55°, +55°', runs: [pRun(0, d), pRun(-55, d), pRun(55, d)] },
  };
}
export const PRESETS = presets();

/** Diffracted-beam directions (lab frame, unit vectors) of every reflection recorded so far in a run,
 *  i.e. crossing the Ewald sphere between run.start and `upTo` (degrees). Used to show the frame built up to the current angle. */
export function recordedDirs(refl: Refl[], run: Run, lambda: number, upTo: number): { i: number; d: THREE.Vector3 }[] {
  const out: { i: number; d: THREE.Vector3 }[] = [];
  if (upTo <= run.start) return out;
  const k0 = 1 / lambda;
  const M = run.axis === 'omega' ? new THREE.Matrix3() : rotZ(run.omega * D2R).multiply(rotX(run.chi * D2R));
  const pre = run.axis === 'omega' ? rotX(run.chi * D2R).multiply(rotZ(run.phi * D2R)) : new THREE.Matrix3();
  const e = M.elements;
  const mx0 = e[0], mx1 = e[3], mx2 = e[6];
  const v = new THREE.Vector3();
  const R = new THREE.Matrix3();
  for (let i = 0; i < refl.length; i++) {
    v.copy(refl[i].g0).applyMatrix3(pre);
    const g2 = v.lengthSq();
    const D = -lambda * g2 / 2 - mx2 * v.z;
    const A = mx0 * v.x + mx1 * v.y;
    const B = -mx0 * v.y + mx1 * v.x;
    const r = Math.hypot(A, B);
    if (r < 1e-12 || Math.abs(D) > r) continue;
    const base = Math.atan2(B, A);
    const dd = Math.acos(D / r);
    for (const th of [base + dd, base - dd]) {
      if (!inRange(th / D2R, run.start, upTo)) continue;
      R.copy(M).multiply(rotZ(th));
      const g = v.clone().applyMatrix3(R);
      g.x += k0;
      out.push({ i, d: g.normalize() });
    }
  }
  return out;
}
