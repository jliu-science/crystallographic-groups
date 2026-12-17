import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import type { ElementSpec } from '../data/symmetryElementsCatalog.ts';
import { obHtml } from '../lib/ob.tsx';
import { clearGroup, useScene } from '../three/useScene.ts';

const COL = {
  H: '#7ea3c4',
  P: '#b399d4',
  G: '#dc7b62',
  ink: '#f0ede6',
  amber: '#d4a56a',
  teal: '#6cb8a6',
  muted: '#9aa0aa',
  oppHand: '#7ea3c4',
};

const ease = (x: number) => x * x * (3 - 2 * x);

/** Compute the exact 4-atom Cartesian coordinates of copy k (k >= 0) for a showcase element. */
function computeCopy(
  spec: ElementSpec,
  baseAtoms: THREE.Vector3[],
  k: number,
  T: number,
): { atoms: THREE.Vector3[]; handedness: 1 | -1 } {
  const atoms = baseAtoms.map((p) => p.clone());
  let hand: 1 | -1 = 1;
  const rad = THREE.MathUtils.degToRad(spec.stepDeg);
  const shift = new THREE.Vector3(spec.stepShift[0] * T, spec.stepShift[1] * T, spec.stepShift[2] * T);
  const nrm = spec.planeNormal ? new THREE.Vector3(...spec.planeNormal).normalize() : null;

  for (let i = 0; i < k; i++) {
    for (const p of atoms) {
      if (spec.kind === 'rotation' || spec.kind === 'screw') {
        p.applyAxisAngle(new THREE.Vector3(0, 0, 1), rad);
        p.add(shift);
      } else if (spec.kind === 'inversion') {
        p.negate();
      } else if (spec.kind === 'rotoinversion') {
        p.applyAxisAngle(new THREE.Vector3(0, 0, 1), rad);
        p.negate();
      } else if (nrm) {
        // reflect across plane through origin with unit normal nrm, then add glide shift
        const d = p.dot(nrm);
        p.addScaledVector(nrm, -2 * d).add(shift);
      }
    }
    hand = (hand * spec.det) as 1 | -1;
  }
  return { atoms, handedness: hand };
}

/** Interpolate one step from copy k to copy k+1 along the geometrically meaningful ITA path. */
function stepPoint(
  spec: ElementSpec,
  p0: THREE.Vector3,
  s: number,
  T: number,
  overrideShift?: [number, number, number],
): THREE.Vector3 {
  const rad = THREE.MathUtils.degToRad(spec.stepDeg);
  const shArr = overrideShift ?? spec.stepShift;
  const shift = new THREE.Vector3(shArr[0] * T, shArr[1] * T, shArr[2] * T);
  const zAxis = new THREE.Vector3(0, 0, 1);

  if (spec.kind === 'rotation' || spec.kind === 'screw') {
    const t = ease(s);
    return p0.clone().applyAxisAngle(zAxis, rad * t).addScaledVector(shift, t);
  }
  if (spec.kind === 'inversion') {
    const t = ease(s);
    return p0.clone().lerp(p0.clone().negate(), t);
  }
  if (spec.kind === 'rotoinversion') {
    // phase 1: rotate around z; phase 2: invert straight through origin
    const s1 = ease(Math.min(1, s / 0.52));
    const s2 = ease(Math.max(0, (s - 0.52) / 0.48));
    const mid = p0.clone().applyAxisAngle(zAxis, rad * s1);
    return mid.clone().lerp(mid.clone().negate(), s2);
  }
  // mirror or glide
  const nrm = new THREE.Vector3(...(spec.planeNormal ?? [0, 1, 0])).normalize();
  const hasGlide = shift.lengthSq() > 1e-8;
  const s1 = ease(hasGlide ? Math.min(1, s / 0.5) : s);
  const s2 = hasGlide ? ease(Math.max(0, (s - 0.5) / 0.5)) : 0;
  const refl = p0.clone().addScaledVector(nrm, -2 * p0.dot(nrm));
  return p0.clone().lerp(refl, s1).addScaledVector(shift, s2);
}

/** Build one chiral 4-atom motif mesh group (centre + 3 distinct arms). */
function makeMotifMesh(coreColor: string, opacity: number, scale = 1) {
  const g = new THREE.Group();
  const mats: (THREE.MeshBasicMaterial | THREE.LineBasicMaterial)[] = [];
  const coreMat = new THREE.MeshBasicMaterial({ color: coreColor, transparent: true, opacity });
  mats.push(coreMat);
  const armCols = [COL.amber, COL.teal, COL.ink];
  const armRad = [0.064 * scale, 0.048 * scale, 0.036 * scale];
  const spheres: THREE.Mesh[] = [
    new THREE.Mesh(new THREE.SphereGeometry(0.08 * scale, 18, 14), coreMat),
  ];
  armCols.forEach((c, i) => {
    const m = new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity });
    mats.push(m);
    spheres.push(new THREE.Mesh(new THREE.SphereGeometry(armRad[i], 14, 10), m));
  });
  spheres.forEach((sp) => g.add(sp));
  const bondMat = new THREE.LineBasicMaterial({ color: coreColor, transparent: true, opacity });
  mats.push(bondMat);
  const bondGeo = new THREE.BufferGeometry().setFromPoints(Array.from({ length: 6 }, () => new THREE.Vector3()));
  const bonds = new THREE.LineSegments(bondGeo, bondMat);
  g.add(bonds);

  const setPositions = (pts: THREE.Vector3[]) => {
    spheres.forEach((sp, i) => sp.position.copy(pts[i]));
    const attr = bondGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < 3; i++) {
      attr.setXYZ(2 * i, pts[0].x, pts[0].y, pts[0].z);
      attr.setXYZ(2 * i + 1, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
    }
    attr.needsUpdate = true;
  };
  const setOpacity = (op: number) => {
    mats.forEach((m) => { m.opacity = op; });
  };
  const setCoreColor = (col: string) => {
    coreMat.color.set(col);
    bondMat.color.set(col);
  };
  return { g, setPositions, setOpacity, setCoreColor };
}

function cssLbl(html: string, cls: string, color?: string) {
  const el = document.createElement('div');
  el.className = cls;
  el.innerHTML = html;
  if (color) el.style.color = color;
  return new CSS2DObject(el);
}

/** Add a slim 3D arrow (line + cone tip) from a to b. */
function makeArrow(a: THREE.Vector3, b: THREE.Vector3, color: string, opacity = 0.9) {
  const grp = new THREE.Group();
  const dir = b.clone().sub(a);
  const len = dir.length();
  if (len < 1e-5) return grp;
  const u = dir.clone().divideScalar(len);
  const headLen = Math.min(0.18, len * 0.28);
  const shaftEnd = b.clone().addScaledVector(u, -headLen * 0.7);
  grp.add(new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([a, shaftEnd]),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity }),
  ));
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, headLen, 12),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity }),
  );
  cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), u);
  cone.position.copy(b).addScaledVector(u, -headLen * 0.5);
  grp.add(cone);
  return grp;
}

export function SingleElement3D({
  spec,
  step,
  playCycle,
  paused = false,
  animEpoch,
  compact = false,
  onStepSettled,
  onStepFinished,
}: {
  spec: ElementSpec;
  /** Number of operations applied so far (1 .. spec.cycleSteps). */
  step: number;
  playCycle: boolean;
  /** Freeze the current step's 3D interpolation in place while allowing 3D camera orbit. */
  paused?: boolean;
  animEpoch: number;
  compact?: boolean;
  onStepSettled?: () => void;
  onStepFinished?: () => void;
}) {
  const { mountRef, ctx } = useScene(compact ? 5.6 : 5.2);
  const onSettledRef = useRef(onStepSettled);
  onSettledRef.current = onStepSettled;
  const onDoneRef = useRef(onStepFinished);
  onDoneRef.current = onStepFinished;
  const playRef = useRef(playCycle);
  playRef.current = playCycle;
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const gizmoRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    if (ctx && paused) {
      ctx.controls.autoRotate = false;
    }
  }, [ctx, paused]);

  // Compute showcase geometry scale T and base chiral motif coordinates
  const reps = spec.screwRepeats ?? 1;
  const T = spec.kind === 'screw'
    ? (reps === 1 ? 2.2 : reps === 2 ? 1.38 : 0.96)
    : 2.2;

  const animRef = useRef<{
    moving: ReturnType<typeof makeMotifMesh>;
    trailGeo: THREE.BufferGeometry;
    trailMat: THREE.LineBasicMaterial;
    fromAtoms: THREE.Vector3[];
    eGhost?: ReturnType<typeof makeMotifMesh>;
    eTrailGeo?: THREE.BufferGeometry;
    elapsedMs: number;
    lastNow: number | null;
    settledNotified: boolean;
    notified: boolean;
  } | null>(null);

  // Build static element geometry + accumulated copies (0 .. step-1) + active moving copy (step-1 -> step)
  useEffect(() => {
    if (!ctx) return;
    const root = new THREE.Group();
    ctx.root.add(root);

    const accent = spec.hasTranslation ? COL.G : COL.P;
    const zAxis = new THREE.Vector3(0, 0, 1);
    const up = new THREE.Vector3(0, 1, 0);

    // Choose ideal starting position for copy 0 depending on element type
    const zStart = spec.kind === 'screw'
      ? -(reps * T) / 2
      : spec.kind === 'rotoinversion'
        ? 0.55
        : spec.kind === 'inversion'
          ? 0.45
          : spec.kind === 'glide'
            ? (spec.stepShift[2] > 0 ? -0.45 : 0.1)
            : 0;

    let origin0: THREE.Vector3;
    if (spec.kind === 'mirror' || spec.kind === 'glide') {
      const nrm = new THREE.Vector3(...(spec.planeNormal ?? [0, 1, 0])).normalize();
      const sVec = new THREE.Vector3(spec.stepShift[0] * T, spec.stepShift[1] * T, spec.stepShift[2] * T);
      // start on the camera-facing side of the plane (-y for xz planes, +x for yz planes) and at -1 × sVec so copies 0, 1, 2 spread clearly across the view
      const side = nrm.y > 0.5 ? -0.82 : 0.82;
      origin0 = nrm.clone().multiplyScalar(side).addScaledVector(sVec, -1);
      if (spec.kind === 'mirror') origin0.set(0.15, -0.85, 0.15);
    } else if (spec.kind === 'inversion') {
      origin0 = new THREE.Vector3(0.88, -0.52, zStart);
    } else {
      origin0 = new THREE.Vector3(0.95, 0.18, zStart);
    }

    // Asymmetric chiral tetrahedron (3 orthogonal-ish arms of different lengths)
    const S = compact ? 0.34 : 0.38;
    const armDirs = [
      new THREE.Vector3(1, 0.15, 0.1).normalize().multiplyScalar(S * 1.15),
      new THREE.Vector3(-0.35, 0.92, 0.15).normalize().multiplyScalar(S * 0.88),
      new THREE.Vector3(-0.25, -0.35, 0.95).normalize().multiplyScalar(S * 0.68),
    ];
    const baseAtoms = [origin0, ...armDirs.map((d) => origin0.clone().add(d))];

    // ---------------- Element geometry ----------------
    if (spec.kind === 'rotation' || spec.kind === 'screw' || spec.kind === 'rotoinversion') {
      const halfH = spec.kind === 'screw' ? (reps * T) / 2 + 0.52 : 1.55;
      const axMat = new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.92 });
      const ra = 0.026;
      if (spec.kind === 'screw') {
        const dash = 0.14, gap = 0.09;
        for (let z = -halfH; z < halfH; z += dash + gap) {
          const z1 = Math.min(halfH, z + dash);
          const cyl = new THREE.Mesh(new THREE.CylinderGeometry(ra, ra, z1 - z, 10, 1, true), axMat);
          cyl.quaternion.setFromUnitVectors(up, zAxis);
          cyl.position.set(0, 0, (z + z1) / 2);
          root.add(cyl);
        }
        // Lattice repeat ticks along the screw axis: zStart + m * T
        for (let m = 0; m <= reps; m++) {
          const zm = zStart + m * T;
          const ringPts: THREE.Vector3[] = [];
          const rr = 0.97;
          for (let i = 0; i <= 64; i++) {
            const a = (i / 64) * Math.PI * 2;
            ringPts.push(new THREE.Vector3(Math.cos(a) * rr, Math.sin(a) * rr, zm));
          }
          root.add(new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(ringPts),
            new THREE.LineBasicMaterial({ color: COL.H, transparent: true, opacity: m === 0 || m === reps ? 0.34 : 0.18 }),
          ));
          const lbl = cssLbl(m === 0 ? '0' : m === 1 ? '1 T' : `${m} T`, 'lbl elx-tick', COL.H);
          lbl.position.set(-rr - 0.18, 0, zm);
          root.add(lbl);
        }
        // Vertical 1 T bracket on the left showing the lattice repeat
        const bx = -1.24;
        root.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(bx + 0.08, 0, zStart),
            new THREE.Vector3(bx, 0, zStart),
            new THREE.Vector3(bx, 0, zStart + T),
            new THREE.Vector3(bx + 0.08, 0, zStart + T),
          ]),
          new THREE.LineBasicMaterial({ color: COL.H, transparent: true, opacity: 0.5 }),
        ));
      } else {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(ra, ra, halfH * 2, 12, 1, true), axMat);
        cyl.quaternion.setFromUnitVectors(up, zAxis);
        root.add(cyl);
        // Subtle equatorial guide ring at z = 0
        const ringPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 64; i++) {
          const a = (i / 64) * Math.PI * 2;
          ringPts.push(new THREE.Vector3(Math.cos(a) * 0.97, Math.sin(a) * 0.97, 0));
        }
        root.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(ringPts),
          new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.22 }),
        ));
      }

      if (spec.kind === 'rotoinversion') {
        // Luminous white inversion centre on the axis at (0, 0, 0)
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.085, 18, 14),
          new THREE.MeshBasicMaterial({ color: COL.ink }),
        );
        root.add(dot);
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(0.145, 18, 14),
          new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.25 }),
        );
        root.add(halo);
        if (spec.id === '6bar') {
          // Subtle ghost horizontal mirror plane z = 0 to show (6̄)³ = m
          const mGeo = new THREE.CircleGeometry(1.18, 48);
          root.add(new THREE.Mesh(mGeo, new THREE.MeshBasicMaterial({ color: COL.P, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false })));
        }
      }

      const topLbl = cssLbl(`${obHtml(spec.symbol)} <small class="elx-orient">∥ c</small>`, 'lbl sx-lbl', accent);
      topLbl.position.set(0, 0, halfH + 0.16);
      root.add(topLbl);
    } else if (spec.kind === 'inversion') {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 16), new THREE.MeshBasicMaterial({ color: accent }));
      root.add(dot);
      const halo = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 16), new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.22 }));
      root.add(halo);
      // Faint 3D coordinate crosshairs through the inversion centre
      for (const axis of [new THREE.Vector3(1.15, 0, 0), new THREE.Vector3(0, 1.15, 0), new THREE.Vector3(0, 0, 1.15)]) {
        root.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([axis.clone().negate(), axis]),
          new THREE.LineBasicMaterial({ color: COL.H, transparent: true, opacity: 0.2 }),
        ));
      }
      const lbl = cssLbl(obHtml('1̄'), 'lbl sx-lbl', accent);
      lbl.position.set(0.14, 0.14, 0.2);
      root.add(lbl);
    } else {
      // Mirror or glide plane through origin with normal planeNormal (always vertical, u2 = +z)
      const nrm = new THREE.Vector3(...(spec.planeNormal ?? [0, 1, 0])).normalize();
      const u2 = new THREE.Vector3(0, 0, 1);
      const u1 = Math.abs(nrm.x) < 0.5 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const W = 1.65, H = 1.45;
      const corners = [
        u1.clone().multiplyScalar(-W).addScaledVector(u2, -H),
        u1.clone().multiplyScalar(W).addScaledVector(u2, -H),
        u1.clone().multiplyScalar(W).addScaledVector(u2, H),
        u1.clone().multiplyScalar(-W).addScaledVector(u2, H),
      ];
      const pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.Float32BufferAttribute([
        ...corners[0].toArray(), ...corners[1].toArray(), ...corners[2].toArray(),
        ...corners[0].toArray(), ...corners[2].toArray(), ...corners[3].toArray(),
      ], 3));
      root.add(new THREE.Mesh(pGeo, new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })));
      const edgeMat = spec.kind === 'glide'
        ? new THREE.LineDashedMaterial({ color: accent, transparent: true, opacity: 0.85, dashSize: 0.14, gapSize: 0.09 })
        : new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.88 });
      const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(corners), edgeMat);
      if (spec.kind === 'glide') loop.computeLineDistances();
      root.add(loop);

      // Subtle reference grid lines on the plane
      for (const f of [-0.5, 0, 0.5]) {
        root.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            u1.clone().multiplyScalar(f * W * 2).addScaledVector(u2, -H),
            u1.clone().multiplyScalar(f * W * 2).addScaledVector(u2, H),
          ]),
          new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.12 }),
        ));
        root.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints([
            u1.clone().multiplyScalar(-W).addScaledVector(u2, f * H * 2),
            u1.clone().multiplyScalar(W).addScaledVector(u2, f * H * 2),
          ]),
          new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.12 }),
        ));
      }

      // Glide vector arrow(s) right on the plane with explicit axis-fraction labels
      if (spec.kind === 'glide') {
        const gVec = new THREE.Vector3(spec.stepShift[0] * T, spec.stepShift[1] * T, spec.stepShift[2] * T);
        const startA = gVec.clone().multiplyScalar(-0.5);
        const endA = gVec.clone().multiplyScalar(0.5);
        root.add(makeArrow(startA, endA, COL.amber, 0.95));
        const primaryTxt =
          spec.id === 'a' ? '½a' :
          spec.id === 'b' || spec.id === 'e' ? '½b' :
          spec.id === 'c' ? '½c' :
          spec.id === 'n' ? '½(a+c)' :
          spec.id === 'd' ? '¼(a+c)' : '';
        if (primaryTxt) {
          const gLbl = cssLbl(primaryTxt, 'lbl elx-vec', COL.amber);
          gLbl.position.copy(endA).addScaledVector(gVec.clone().normalize(), 0.16);
          root.add(gLbl);
        }
        if (spec.altShift) {
          const g2 = new THREE.Vector3(spec.altShift[0] * T, spec.altShift[1] * T, spec.altShift[2] * T);
          const endB = g2.clone().multiplyScalar(0.5);
          root.add(makeArrow(g2.clone().multiplyScalar(-0.5), endB, COL.G, 0.85));
          const g2Lbl = cssLbl('½c', 'lbl elx-vec', COL.G);
          g2Lbl.position.copy(endB).addScaledVector(g2.clone().normalize(), 0.16);
          root.add(g2Lbl);
        }
      }

      const perpAxis = Math.abs(nrm.x) > 0.5 ? 'a' : 'b';
      const lbl = cssLbl(`${obHtml(spec.symbol)} <small class="elx-orient">⊥ ${perpAxis}</small>`, 'lbl sx-lbl', accent);
      lbl.position.copy(corners[2]).addScaledVector(u2, 0.14);
      root.add(lbl);
    }

    // ---------------- Static accumulated copies (0 .. step-1) + their past trails ----------------
    const NTR = 60;
    const prevCopies: { atoms: THREE.Vector3[]; handedness: 1 | -1 }[] = [];
    for (let k = 0; k < step; k++) {
      const c = computeCopy(spec, baseAtoms, k, T);
      prevCopies.push(c);
      const isOrig = k === 0;
      const coreCol = c.handedness > 0 ? COL.ink : COL.oppHand;
      const op = isOrig ? 1.0 : 0.72;
      const m = makeMotifMesh(coreCol, op, compact ? 0.88 : 1);
      m.setPositions(c.atoms);
      root.add(m.g);

      // Compact index & hand tag on each settled copy
      const handTxt = spec.det < 0 ? (c.handedness > 0 ? ' · R' : ' · L') : '';
      const tag = cssLbl(`${k}${handTxt}`, `lbl elx-copy ${isOrig ? 'orig' : ''}`, c.handedness > 0 ? COL.ink : COL.oppHand);
      tag.position.copy(c.atoms[0]).add(new THREE.Vector3(0, 0, 0.22));
      root.add(tag);

      // Completed trajectory trail from k-1 -> k
      if (k > 0) {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i <= NTR; i++) pts.push(stepPoint(spec, prevCopies[k - 1].atoms[0], i / NTR, T));
        root.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.38 }),
        ));
      }
    }

    // ---------------- Active moving copy (step-1 -> step) ----------------
    const fromCopy = prevCopies[step - 1];
    const nextHand = (fromCopy.handedness * spec.det) as 1 | -1;
    const moving = makeMotifMesh(nextHand > 0 ? accent : COL.oppHand, 1, compact ? 0.88 : 1);
    moving.setPositions(fromCopy.atoms);
    root.add(moving.g);

    const trailPts: THREE.Vector3[] = [];
    for (let i = 0; i <= NTR; i++) trailPts.push(stepPoint(spec, fromCopy.atoms[0], i / NTR, T));
    const trailGeo = new THREE.BufferGeometry().setFromPoints(trailPts);
    trailGeo.setDrawRange(0, 0);
    const trailMat = new THREE.LineBasicMaterial({ color: accent, transparent: true, opacity: 0.9 });
    root.add(new THREE.Line(trailGeo, trailMat));

    // For inversion / rotoinversion, show a subtle dashed guide ray through the origin
    if (spec.kind === 'inversion' || spec.kind === 'rotoinversion') {
      const targetC = computeCopy(spec, baseAtoms, step, T);
      const midPt = spec.kind === 'rotoinversion'
        ? fromCopy.atoms[0].clone().applyAxisAngle(zAxis, THREE.MathUtils.degToRad(spec.stepDeg))
        : fromCopy.atoms[0].clone();
      const ray = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([midPt, targetC.atoms[0]]),
        new THREE.LineDashedMaterial({ color: COL.ink, transparent: true, opacity: 0.35, dashSize: 0.08, gapSize: 0.06 }),
      );
      ray.computeLineDistances();
      root.add(ray);
    }

    // For e-glide on step 1, show the companion orthogonal glide image as a translucent ghost!
    let eGhost: ReturnType<typeof makeMotifMesh> | undefined;
    let eTrailGeo: THREE.BufferGeometry | undefined;
    if (spec.altShift && step === 1) {
      eGhost = makeMotifMesh(COL.G, 0.5, compact ? 0.85 : 0.95);
      eGhost.setPositions(fromCopy.atoms);
      root.add(eGhost.g);
      const ePts: THREE.Vector3[] = [];
      for (let i = 0; i <= NTR; i++) ePts.push(stepPoint(spec, fromCopy.atoms[0], i / NTR, T, spec.altShift));
      eTrailGeo = new THREE.BufferGeometry().setFromPoints(ePts);
      eTrailGeo.setDrawRange(0, 0);
      root.add(new THREE.Line(eTrailGeo, new THREE.LineBasicMaterial({ color: COL.G, transparent: true, opacity: 0.5 })));
    }

    animRef.current = {
      moving,
      trailGeo,
      trailMat,
      fromAtoms: fromCopy.atoms,
      eGhost,
      eTrailGeo,
      elapsedMs: 0,
      lastNow: null,
      settledNotified: false,
      notified: false,
    };

    return () => {
      clearGroup(root);
      ctx.root.remove(root);
      animRef.current = null;
    };
  }, [ctx, spec, step, animEpoch, T, reps, compact]);

  // Keep camera framed cleanly on container resize
  useEffect(() => {
    if (!ctx) return;
    const fit = () => {
      const w = ctx.dom.clientWidth, h = ctx.dom.clientHeight;
      if (!w || !h) return;
      const R = compact ? 2.6 : 2.55;
      const vf = THREE.MathUtils.degToRad(ctx.camera.fov) / 2;
      const hf = Math.atan(Math.tan(vf) * (w / h));
      const dist = R / Math.sin(Math.min(vf, hf));
      const dir = ctx.camera.position.clone().sub(ctx.controls.target).normalize();
      ctx.camera.position.copy(ctx.controls.target).addScaledVector(dir, dist);
      ctx.controls.update();
    };
    const ro = new ResizeObserver(() => requestAnimationFrame(fit));
    ro.observe(ctx.dom);
    fit();
    return () => ro.disconnect();
  }, [ctx, compact]);

  // Animation loop
  useEffect(() => {
    if (!ctx) return;
    const HOLD0 = 260;
    const MOVE = 1650;
    const HOLD1 = 1050;
    const NTR = 60;
    const isHex = Math.abs(spec.stepDeg) === 120 || Math.abs(spec.stepDeg) === 60;
    const gizmoAxes = [
      { name: 'a', dir: new THREE.Vector3(1, 0, 0), col: '#f28b73' },
      {
        name: 'b',
        dir: isHex ? new THREE.Vector3(-0.5, Math.sqrt(3) / 2, 0) : new THREE.Vector3(0, 1, 0),
        col: '#5fd3b3',
      },
      { name: 'c', dir: new THREE.Vector3(0, 0, 1), col: '#7db8ff' },
    ];
    const invQ = new THREE.Quaternion();
    const tmpV = new THREE.Vector3();

    const f = (now: number) => {
      // Update bottom-right crystallographic axis HUD gizmo to match live 3D camera angle
      const svg = gizmoRef.current;
      if (svg) {
        invQ.copy(ctx.camera.quaternion).invert();
        const cx = 44, cy = 46, R = 23;
        const proj = gizmoAxes
          .map((ax) => {
            tmpV.copy(ax.dir).applyQuaternion(invQ);
            return { ...ax, vx: tmpV.x, vy: tmpV.y, vz: tmpV.z };
          })
          .sort((u, v) => u.vz - v.vz);

        let markup = '';
        for (const p of proj) {
          const ex = cx + p.vx * R;
          const ey = cy - p.vy * R;
          const len2d = Math.hypot(p.vx * R, p.vy * R);
          const op = p.vz < -0.4 ? 0.62 : 0.96;
          if (len2d > 3) {
            const ux = (p.vx * R) / len2d;
            const uy = (-p.vy * R) / len2d;
            const px = -uy, py = ux;
            const hl = 6.2, hw = 2.9;
            const sx = ex - ux * (hl * 0.75);
            const sy = ey - uy * (hl * 0.75);
            const b1x = ex - ux * hl + px * hw, b1y = ey - uy * hl + py * hw;
            const b2x = ex - ux * hl - px * hw, b2y = ey - uy * hl - py * hw;
            markup += `<line x1="${cx}" y1="${cy}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}" stroke="${p.col}" stroke-width="1.75" stroke-linecap="round" opacity="${op}"/>`;
            markup += `<polygon points="${ex.toFixed(1)},${ey.toFixed(1)} ${b1x.toFixed(1)},${b1y.toFixed(1)} ${b2x.toFixed(1)},${b2y.toFixed(1)}" fill="${p.col}" opacity="${op}"/>`;
          }
          const lx = cx + p.vx * (R + 10.5);
          const ly = cy - p.vy * (R + 10.5);
          markup += `<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="${p.col}" opacity="${op}" text-anchor="middle" dominant-baseline="central" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="13.5">${p.name}</text>`;
        }
        markup += `<circle cx="${cx}" cy="${cy}" r="2.2" fill="#d6dae2"/>`;
        svg.innerHTML = markup;
      }

      const a = animRef.current;
      if (!a) return;
      if (!pausedRef.current) {
        if (a.lastNow !== null) {
          a.elapsedMs += Math.max(0, now - a.lastNow);
        }
        a.lastNow = now;
      } else {
        a.lastNow = null;
      }
      const dt = a.elapsedMs;
      const s = THREE.MathUtils.clamp((dt - HOLD0) / MOVE, 0, 1);
      const pts = a.fromAtoms.map((p) => stepPoint(spec, p, s, T));
      a.moving.setPositions(pts);
      a.trailGeo.setDrawRange(0, Math.round(s * NTR) + 1);
      if (a.eGhost && a.eTrailGeo && spec.altShift) {
        a.eGhost.setPositions(a.fromAtoms.map((p) => stepPoint(spec, p, s, T, spec.altShift)));
        a.eTrailGeo.setDrawRange(0, Math.round(s * NTR) + 1);
      }
      if (dt >= HOLD0 + MOVE && !a.settledNotified) {
        a.settledNotified = true;
        if (onSettledRef.current) onSettledRef.current();
      }
      if (dt > HOLD0 + MOVE + HOLD1) {
        if (playRef.current && onDoneRef.current && !a.notified) {
          a.notified = true;
          onDoneRef.current();
        }
      }
    };
    ctx.onFrame.add(f);
    return () => { ctx.onFrame.delete(f); };
  }, [ctx, spec, T]);

  return (
    <>
      <div className="elx-canvas" ref={mountRef} />
      <svg
        ref={gizmoRef}
        className={`elx-gizmo ${compact ? 'compact' : ''}`}
        viewBox="0 0 88 88"
        aria-hidden="true"
      />
    </>
  );
}
