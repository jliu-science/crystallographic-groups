import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { HOLOHEDRIES } from '../crystallography/iucrHierarchy.ts';
import { buildCellBasis, getCachedSpaceGroupOps } from '../crystallography/symmetryEngine.ts';
import type { SpaceGroupEntry, Vec3 } from '../crystallography/types.ts';
import { obHtml, ob, obs } from '../lib/ob.tsx';
import { classesOf, frac, symmetryElementsInCell, type ElClass, type ElKind, type SymEl } from '../lib/symElements.ts';
import { clearGroup, useScene } from '../three/useScene.ts';

/*
 * All symmetry elements of a space group inside one unit cell, in the site's group colours:
 *   purple (P) — elements without an intrinsic translation: rotation axes, mirrors, 1̄, rotoinversion axes;
 *                they pass unchanged into the point group;
 *   coral  (G) — screw axes and glide planes: they carry a translation, and only the space group has them;
 *   blue   (H) — the cell and its lattice points.
 * A tour visits each kind of element in turn and plays its operation on a small chiral motif.
 */
const C = { H: '#7ea3c4', P: '#b399d4', G: '#dc7b62', ink: '#f0ede6', amber: '#d4a56a', muted: '#9aa0aa' };
const isG = (k: ElKind) => k === 'screw' || k === 'glide';
const colOf = (k: ElKind) => (isG(k) ? C.G : C.P);

const cache = new Map<number, SymEl[]>();
function elementsOf(sg: SpaceGroupEntry, toCart: (f: Vec3) => Vec3, hex: boolean) {
  let e = cache.get(sg.number);
  if (!e) { e = symmetryElementsInCell(getCachedSpaceGroupOps(sg), toCart, hex); cache.set(sg.number, e); }
  return e;
}

const KIND_NAME: Record<ElKind, string> = {
  rotation: 'rotation axis', screw: 'screw axis', rotoinversion: 'rotoinversion axis', inversion: 'inversion centre', mirror: 'mirror plane', glide: 'glide plane',
};
const dirStr = (v: Vec3) => `[${v.map((x) => (x < 0 ? `${-x}\u0304` : `${x}`)).join('')}]`;
const hklStr = (v: Vec3) => `(${v.map((x) => (x < 0 ? `${-x}\u0304` : `${x}`)).join('')})`;
const vecStr = (v: Vec3) => `(${v.map((x) => (Math.abs(x) < 1e-9 ? '0' : (x < 0 ? '−' : '') + frac(Math.abs(x)))).join(', ')})`;

function explain(c: ElClass, e: SymEl): { head: string; body: string } {
  const sym = c.symbol;
  if (e.type === 'axis') {
    const n = e.n, deg = 360 / n;
    const dots = e.dots.length && e.kind !== 'rotoinversion' ? ' The white dots on it are rotoinversion points: the axis is also a 3̄, 4̄ or 6̄ there.' : '';
    if (e.kind === 'rotation') return { head: `${sym} ${KIND_NAME.rotation} ∥ ${dirStr(e.dir)}`, body: `Turn by ${deg}°. No translation, so the point group keeps it as it is.${dots}` };
    if (e.kind === 'screw') {
      const p = Number([...'₀₁₂₃₄₅'].indexOf(sym.slice(-1)));
      return { head: `${sym} ${KIND_NAME.screw} ∥ ${dirStr(e.dir)}`, body: `Turn by ${deg}° and slide ${p}/${n} of the lattice repeat along the axis. In the point group the slide is gone: it becomes a plain ${n}.${dots}` };
    }
    return { head: `${sym} ${KIND_NAME.rotoinversion} ∥ ${dirStr(e.dir)}`, body: `Turn by ${deg}°, then invert through the dot on the axis.` };
  }
  if (e.type === 'point') return { head: `${sym} ${KIND_NAME.inversion}`, body: 'Send every point straight through the centre to the other side.' };
  const at = e.at ? `, ${e.at}` : '';
  if (e.kind === 'mirror') return { head: `${KIND_NAME.mirror} ${hklStr(e.hkl)}${at}`, body: 'Reflect across the plane.' };
  const what = sym === 'e' ? 'two glides share this plane (e), one shown' : sym === 'n' ? 'half a face diagonal' : sym === 'd' ? 'a quarter of a diagonal' : sym === 'g' ? 'a general glide vector' : `half the ${sym} repeat`;
  return { head: `${sym}-${KIND_NAME.glide} ${hklStr(e.hkl)}${at}`, body: `Reflect, then slide by ${vecStr(e.op.g)}: ${what}. In the point group it is just a mirror m.` };
}

type Item = { el: SymEl; cls: string; obj: THREE.Object3D; mats: THREE.Material[]; base: number[]; lbl: CSS2DObject };

export function SymElements3D({ sg, focusSymbol }: { sg: SpaceGroupEntry; focusSymbol?: string }) {
  const { mountRef, ctx } = useScene(7.2);
  const cell = HOLOHEDRIES[sg.holohedry].defaultCell;
  const basis = useMemo(() => buildCellBasis(cell), [cell]);
  const els = useMemo(() => elementsOf(sg, basis.fracToCart, cell.gamma === 120), [sg, basis, cell]);
  const classes = useMemo(() => classesOf(els), [els]);
  const [focus, setFocus] = useState(0);
  const [tour, setTour] = useState(true);
  const [help, setHelp] = useState(false);
  const [chipHelp, setChipHelp] = useState(false);
  const items = useRef<Item[]>([]);
  const motif = useRef<{ group: THREE.Group; start: (e: SymEl, color: string) => void; frame: (s: number, fade: number) => void } | null>(null);
  const clsRef = useRef(classes);
  clsRef.current = classes;
  const tourRef = useRef(tour);
  tourRef.current = tour;
  const focusRef = useRef(focus);
  focusRef.current = focus;
  const t0 = useRef(0);

  useEffect(() => {
    if (focusSymbol) {
      const idx = classes.findIndex((c) => c.symbol === focusSymbol);
      if (idx >= 0) {
        setFocus(idx);
        setTour(false);
        t0.current = performance.now();
        return;
      }
    }
    setFocus(0);
    t0.current = performance.now();
  }, [sg.number, focusSymbol, classes]);

  const A = useMemo(() => {
    const m = new THREE.Matrix3().set(basis.aVec[0], basis.bVec[0], basis.cVec[0], basis.aVec[1], basis.bVec[1], basis.cVec[1], basis.aVec[2], basis.bVec[2], basis.cVec[2]);
    return { m, inv: m.clone().invert() };
  }, [basis]);
  const cart = (f: Vec3 | number[]) => new THREE.Vector3(f[0], f[1], f[2]).applyMatrix3(A.m);

  // ---------- scene ----------
  useEffect(() => {
    if (!ctx) return;
    const root = new THREE.Group();
    const dims = [basis.aVec, basis.bVec, basis.cVec].map((v) => Math.hypot(v[0], v[1], v[2]));
    const D = Math.max(...dims);
    const k = 3.2 / D;
    root.scale.setScalar(k);
    root.position.copy(cart([0.5, 0.5, 0.5]).multiplyScalar(-k));
    ctx.root.add(root);
    const r = 0.011 * D; // point sizes in Å
    const ra = 0.0075 * D; // axis radius

    // cell
    const corners: Vec3[] = [];
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) corners.push([x, y, z]);
    const edgePts: THREE.Vector3[] = [];
    for (const a of corners) for (const b of corners) {
      const d = a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);
      if (d === 1 && a.join() < b.join()) edgePts.push(cart(a), cart(b));
    }
    const cellLines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(edgePts), new THREE.LineBasicMaterial({ color: C.H, transparent: true, opacity: 0.75 }));
    root.add(cellLines);
    // cell axes in neutral tones: red/green would read as the coral (G) and green (L) group colours
    const axCol = ['#f0ede6', '#c9cdd4', '#9aa0aa'];
    (['a', 'b', 'c'] as const).forEach((n, i) => {
      const e: Vec3 = [0, 0, 0]; e[i] = 1;
      const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints([cart([0, 0, 0]), cart(e)]), new THREE.LineBasicMaterial({ color: axCol[i], linewidth: 2 }));
      root.add(l);
      const el = document.createElement('div'); el.className = 'lbl lbl-axis sx-ax'; el.textContent = n; el.style.color = axCol[i];
      const o = new CSS2DObject(el); o.position.copy(cart(e.map((x) => x * 1.07))); root.add(o);
    });
    { const el = document.createElement('div'); el.className = 'lbl lbl-axis sx-ax'; el.textContent = 'O'; const o = new CSS2DObject(el); o.position.copy(cart([-0.04, -0.04, -0.04])); root.add(o); }
    // lattice points (corners + centring)
    const ops = getCachedSpaceGroupOps(sg);
    const cents: Vec3[] = [[0, 0, 0], ...ops.filter((o) => o.kind === 'translation').map((o) => o.w24.map((x) => x / 24) as Vec3)];
    const lp: THREE.Vector3[] = [];
    for (const c of cents) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let kk = -1; kk <= 1; kk++) {
      const p = [c[0] + i, c[1] + j, c[2] + kk];
      if (p.every((x) => x > -1e-6 && x < 1 + 1e-6)) lp.push(cart(p));
    }
    const lpGeo = new THREE.SphereGeometry(r * 2.1, 12, 8);
    const lpMesh = new THREE.InstancedMesh(lpGeo, new THREE.MeshBasicMaterial({ color: C.H }), lp.length);
    lp.forEach((p, i) => lpMesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, p.z)));
    root.add(lpMesh);

    // elements
    const list: Item[] = [];
    const up = new THREE.Vector3(0, 1, 0);
    for (const el of els) {
      const color = colOf(el.kind);
      const g = new THREE.Group();
      const mats: THREE.Material[] = [];
      const base: number[] = [];
      let lblAt = new THREE.Vector3();
      if (el.type === 'axis') {
        const p0 = cart(el.ends[0]), p1 = cart(el.ends[1]);
        const len = p0.distanceTo(p1);
        const dir = p1.clone().sub(p0).normalize();
        const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 });
        mats.push(mat); base.push(0.9);
        // screw axes are dashed: one dash per 1/n of the repeat, so the dash rhythm shows the screw
        const segs: [number, number][] = [];
        if (el.kind === 'screw') {
          const step = Math.max(0.35, len / Math.max(4, Math.round(len / (D / (el.n * 1.6)))));
          for (let s = 0; s < len - 1e-6; s += step) segs.push([s, Math.min(len, s + step * 0.62)]);
        } else segs.push([0, len]);
        for (const [s0, s1] of segs) {
          const cyl = new THREE.Mesh(new THREE.CylinderGeometry(ra, ra, s1 - s0, 8, 1, true), mat);
          cyl.quaternion.setFromUnitVectors(up, dir);
          cyl.position.copy(p0).addScaledVector(dir, (s0 + s1) / 2);
          g.add(cyl);
        }
        // rotoinversion: the inversion point(s) on the axis
        for (const d of el.dots) {
          const dm = new THREE.MeshBasicMaterial({ color: C.ink, transparent: true, opacity: 0.95 });
          mats.push(dm); base.push(0.95);
          const s = new THREE.Mesh(new THREE.SphereGeometry(r * 2.4, 14, 10), dm);
          s.position.copy(cart(d)); g.add(s);
        }
        lblAt = (p0.z > p1.z ? p0 : p1).clone().addScaledVector(p0.z > p1.z ? dir.clone().negate() : dir, 0.25);
      } else if (el.type === 'plane') {
        const pts = el.poly.map((p) => cart(p));
        const geo = new THREE.BufferGeometry();
        const v: number[] = [];
        for (let i = 1; i < pts.length - 1; i++) v.push(...pts[0].toArray(), ...pts[i].toArray(), ...pts[i + 1].toArray());
        geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
        const fm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false });
        mats.push(fm); base.push(0.1);
        g.add(new THREE.Mesh(geo, fm));
        const om = el.kind === 'glide'
          ? new THREE.LineDashedMaterial({ color, transparent: true, opacity: 0.85, dashSize: 0.045 * D, gapSize: 0.03 * D })
          : new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.85 });
        mats.push(om); base.push(0.85);
        const loop = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), om);
        if (el.kind === 'glide') loop.computeLineDistances();
        g.add(loop);
        lblAt = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
      } else {
        const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 });
        mats.push(m); base.push(0.95);
        const s = new THREE.Mesh(new THREE.SphereGeometry(r * 2.2, 14, 10), m);
        s.position.copy(cart(el.at)); g.add(s);
        lblAt = cart(el.at).add(new THREE.Vector3(0.02, 0.02, 0.18).multiplyScalar(D / 5));
      }
      const le = document.createElement('div');
      le.className = 'lbl sx-lbl';
      le.innerHTML = obHtml(el.symbol);
      le.style.color = color;
      const lbl = new CSS2DObject(le);
      lbl.position.copy(lblAt);
      lbl.visible = false;
      g.add(lbl);
      root.add(g);
      list.push({ el, cls: `${el.kind}:${el.cls}`, obj: g, mats, base, lbl });
    }
    items.current = list;

    // ---------- motif: a little chiral tetrahedron (amber centre, three different arms) ----------
    const mg = new THREE.Group();
    root.add(mg);
    const arms = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(-0.35, 0.85, 0.05), new THREE.Vector3(-0.3, -0.35, 0.85)];
    const sizes = [1.0, 0.72, 0.5];
    const S = 0.1 * D;
    const mkCopy = (col: string, op: number) => {
      const gg = new THREE.Group();
      const ms: THREE.MeshBasicMaterial[] = [];
      const centre = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op });
      ms.push(centre);
      const atoms: THREE.Mesh[] = [new THREE.Mesh(new THREE.SphereGeometry(r * 3.8, 16, 12), centre)];
      sizes.forEach((sz, i) => {
        const m = new THREE.MeshBasicMaterial({ color: i === 0 ? C.amber : C.ink, transparent: true, opacity: op });
        ms.push(m);
        atoms.push(new THREE.Mesh(new THREE.SphereGeometry(r * 3.2 * sz, 14, 10), m));
      });
      atoms.forEach((a) => gg.add(a));
      const bm = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: op });
      const bonds = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(Array(6).fill(0).map(() => new THREE.Vector3())), bm);
      gg.add(bonds);
      return { gg, atoms, bonds, ms: [...ms, bm] as (THREE.MeshBasicMaterial | THREE.LineBasicMaterial)[] };
    };
    const orig = mkCopy(C.ink, 1);
    const moving = mkCopy(C.ink, 1);
    const trailGeo = new THREE.BufferGeometry();
    const trailMat = new THREE.LineBasicMaterial({ color: C.amber, transparent: true, opacity: 0.7 });
    const trail = new THREE.Line(trailGeo, trailMat);
    mg.add(orig.gg, moving.gg, trail);
    const place = (copy: ReturnType<typeof mkCopy>, P: THREE.Vector3[]) => {
      copy.atoms.forEach((a, i) => a.position.copy(P[i]));
      const pos = copy.bonds.geometry.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < 3; i++) { pos.setXYZ(2 * i, P[0].x, P[0].y, P[0].z); pos.setXYZ(2 * i + 1, P[i + 1].x, P[i + 1].y, P[i + 1].z); }
      pos.needsUpdate = true;
    };
    let X: THREE.Vector3[] = [];
    let path: (p: THREE.Vector3, s: number) => THREE.Vector3 = (p) => p.clone();
    const NTR = 64;
    motif.current = {
      group: mg,
      start(el: SymEl, color: string) {
        const { W, v, g, x0 } = el.op;
        const R = A.m.clone().multiply(new THREE.Matrix3().set(W[0][0], W[0][1], W[0][2], W[1][0], W[1][1], W[1][2], W[2][0], W[2][1], W[2][2])).multiply(A.inv);
        const gC = cart(g), p = cart(x0);
        const centre = cart([0.5, 0.5, 0.5]);
        // motif base: next to the element, on the side facing the cell centre
        let base: THREE.Vector3;
        if (el.type === 'axis') {
          const a0 = cart(el.ends[0]), a1 = cart(el.ends[1]);
          const u = a1.clone().sub(a0).normalize();
          // centre the whole motion (start → image) on the cell middle, so a screw never carries the motif out of the box
          const len = a0.distanceTo(a1);
          const t = THREE.MathUtils.clamp(centre.clone().sub(a0).dot(u) - gC.dot(u) / 2, 0.08 * len, 0.92 * len);
          const foot = a0.clone().addScaledVector(u, t);
          let off = centre.clone().sub(foot).projectOnPlane(u);
          if (off.length() < 1e-3) off = new THREE.Vector3(1, 0.3, 0).projectOnPlane(u);
          base = foot.addScaledVector(off.normalize(), 0.2 * D);
          // rotoinversion: start a little above the inversion point
          if (el.kind === 'rotoinversion' && el.dots.length) base = cart(el.dots[0]).addScaledVector(off, 0.2 * D).addScaledVector(u, 0.12 * D);
        } else if (el.type === 'plane') {
          const pts = el.poly.map((q) => cart(q));
          const c = pts.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / pts.length);
          const nrm = new THREE.Vector3().crossVectors(pts[1].clone().sub(pts[0]), pts[2].clone().sub(pts[0])).normalize();
          const toC = centre.clone().sub(c);
          const inP = toC.clone().projectOnPlane(nrm).multiplyScalar(0.35).sub(gC.clone().multiplyScalar(0.5));
          base = c.add(inP).addScaledVector(nrm, (toC.dot(nrm) >= 0 ? 1 : -1) * 0.17 * D);
        } else base = cart(el.at).add(new THREE.Vector3(0.6, 0.35, 0.45).normalize().multiplyScalar(0.2 * D));
        // a fixed chiral frame, so the image shows the change of hand for improper operations
        X = [base, ...arms.map((a, i) => base.clone().addScaledVector(a.clone().normalize(), S * (0.8 + 0.4 * sizes[i])))];
        place(orig, X);
        // continuous path from x to its image, split as in ITA: location part, then the intrinsic slide
        const det = R.determinant();
        const kind = el.kind;
        const Rp = det > 0 ? R : R.clone().multiplyScalar(-1);
        const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().setFromMatrix3(Rp));
        const ease = (x: number) => x * x * (3 - 2 * x);
        const id = new THREE.Quaternion();
        path = (x: THREE.Vector3, s: number) => {
          if (kind === 'rotation' || kind === 'screw') {
            const qs = id.clone().slerp(q, ease(s));
            return x.clone().sub(p).applyQuaternion(qs).add(p).addScaledVector(gC, ease(s));
          }
          if (kind === 'inversion') return x.clone().lerp(p.clone().multiplyScalar(2).sub(x), ease(s));
          if (kind === 'rotoinversion') {
            const s1 = ease(Math.min(1, s / 0.55)), s2 = ease(Math.max(0, (s - 0.55) / 0.45));
            const y = x.clone().sub(p).applyQuaternion(id.clone().slerp(q, s1)).add(p);
            return y.lerp(p.clone().multiplyScalar(2).sub(y), s2);
          }
          const glide = gC.lengthSq() > 1e-8;
          const s1 = ease(glide ? Math.min(1, s / 0.55) : s), s2 = glide ? ease(Math.max(0, (s - 0.55) / 0.45)) : 0;
          const img = x.clone().sub(p).applyMatrix3(R).add(p);
          return x.clone().lerp(img, s1).addScaledVector(gC, s2);
        };
        moving.ms.forEach((m, i) => { m.color.set(i === 0 || i === 4 ? color : i === 1 ? C.amber : C.ink); });
        trailMat.color.set(color);
        const tp: THREE.Vector3[] = [];
        for (let i = 0; i <= NTR; i++) tp.push(path(X[0], i / NTR));
        trailGeo.setFromPoints(tp);
        trailGeo.setDrawRange(0, 0);
      },
      frame(s: number, fade: number) {
        place(moving, X.map((x) => path(x, s)));
        moving.ms.forEach((m) => { m.opacity = fade; });
        trailGeo.setDrawRange(0, Math.round(s * NTR) + 1);
        trailMat.opacity = 0.75 * fade;
      },
    };

    return () => { clearGroup(root); ctx.root.remove(root); items.current = []; motif.current = null; };
  }, [ctx, els, basis, A, sg]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- focus: highlight one class, label it, start its motif ----------
  useEffect(() => {
    const c = classes[focus < classes.length ? focus : 0];
    const list = items.current;
    for (const it of list) {
      const on = !c || it.cls === c.cls;
      // three levels: the element being played (full), the rest of its kind (quiet), everything else (a whisper)
      it.mats.forEach((m, i) => { m.opacity = c ? (on ? it.base[i] * (it.el.type === 'plane' && i === 0 ? 1.2 : 0.42) : it.base[i] * (it.el.type === 'plane' && i === 0 ? 0.12 : 0.06)) : it.base[i]; });
      it.obj.children.forEach((o) => { if ((o as THREE.Mesh).geometry instanceof THREE.CylinderGeometry) o.scale.set(1, 1, 1); });
      it.lbl.visible = false;
    }
    if (!c) return;
    const centre = cart([0.5, 0.5, 0.5]);
    const mine = list.filter((it) => it.cls === c.cls);
    const dist = (it: Item) => {
      const e = it.el;
      const p = e.type === 'axis' ? cart(e.ends[0]).add(cart(e.ends[1])).multiplyScalar(0.5) : e.type === 'plane' ? e.poly.map((q) => cart(q)).reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / e.poly.length) : cart(e.at);
      return p.distanceTo(centre);
    };
    mine.sort((a, b) => dist(a) - dist(b));
    const rep = mine[0];
    if (rep) {
      rep.mats.forEach((m, i) => { m.opacity = Math.min(1, rep.base[i] * (rep.el.type === 'plane' && i === 0 ? 3 : 1.15)); });
      rep.obj.children.forEach((o) => { if ((o as THREE.Mesh).geometry instanceof THREE.CylinderGeometry) o.scale.set(1.9, 1, 1.9); });
    }
    mine.slice(0, mine.length > 8 ? 1 : 8).forEach((it) => { it.lbl.visible = true; });
    if (mine[0] && motif.current) motif.current.start(mine[0].el, colOf(c.kind));
    t0.current = performance.now();
  }, [focus, classes, ctx, els]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- keep the whole cell in view whatever the shape of the stage (browser zoom, narrow windows) ----------
  useEffect(() => {
    if (!ctx) return;
    const fit = () => {
      const w = ctx.dom.clientWidth, h = ctx.dom.clientHeight;
      if (!w || !h) return;
      const R = 2.9; // radius that holds the scaled cell, its labels and the motif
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
  }, [ctx]);

  // ---------- clock ----------
  useEffect(() => {
    if (!ctx) return;
    const HOLD0 = 500, MOVE = 2300, HOLD1 = 1100, FADE = 450, T = HOLD0 + MOVE + HOLD1 + FADE;
    const f = (now: number) => {
      const m = motif.current;
      if (!m || !clsRef.current.length) { if (m) m.group.visible = false; return; }
      m.group.visible = true;
      const dt = now - t0.current;
      if (dt > T) {
        t0.current = now;
        if (tourRef.current) setFocus((x) => (x + 1) % clsRef.current.length);
        return;
      }
      const s = THREE.MathUtils.clamp((dt - HOLD0) / MOVE, 0, 1);
      const fade = dt > T - FADE ? 1 - (dt - (T - FADE)) / FADE : 1;
      m.frame(s, fade);
    };
    ctx.onFrame.add(f);
    return () => { ctx.onFrame.delete(f); };
  }, [ctx]);

  const fi = focus < classes.length ? focus : 0; // a new group arrives one render before the focus is reset
  const cur = classes[fi];
  const curEl = cur && (() => {
    const centre = [0.5, 0.5, 0.5];
    const d = (e: SymEl) => {
      const p = e.type === 'axis' ? e.ends[0].map((x, i) => (x + e.ends[1][i]) / 2) : e.type === 'plane' ? e.poly.reduce<number[]>((s, q) => s.map((x, i) => x + q[i] / e.poly.length), [0, 0, 0]) : e.at;
      return cart(p).distanceTo(cart(centre));
    };
    return [...cur.items].sort((a, b) => d(a) - d(b))[0];
  })();
  const ex = cur && curEl ? explain(cur, curEl) : null;
  const nP = classes.filter((c) => !isG(c.kind)).length, nG = classes.length - nP;

  return (
    <section className="sx">
      <header className="sx-head">
        <span className="sx-k">Symmetry elements · one unit cell</span>
        <b>{obs(sg.hmPretty)}</b>
        <button className={`sx-q ${help ? 'on' : ''}`} onClick={() => setHelp(!help)} aria-expanded={help} aria-label="How to read this view" title="How to read this view">?</button>
      </header>
      {help && (
        <div className="sx-help" role="dialog" aria-label="How to read this view">
          <button className="sx-x" onClick={() => setHelp(false)} aria-label="Close">×</button>
          <h4>How to read this view</h4>
          <p>Every symmetry element of {obs(sg.hmPretty)} that meets one unit cell, drawn where it really sits.</p>
          <dl>
            <dt><i className="kp" />Purple</dt><dd>No translation: rotation axes, mirrors, inversion centres {ob('1̄')}, rotoinversion axes. They pass unchanged into the point group P.</dd>
            <dt><i className="kg" />Coral</dt><dd>Screw axes and glide planes. They carry a translation, so only the space group G has them; in P they become a plain rotation or mirror.</dd>
            <dt><i className="kh" />Blue</dt><dd>The cell edges and the lattice points (corners and centring points). Axes a, b, c start at the origin O.</dd>
            <dt>Lines and planes</dt><dd>Solid line: rotation axis. Dashed line: screw axis. Line with a white dot: rotoinversion axis, the dot is its inversion point. Filled plane, solid edge: mirror. Filled plane, dashed edge: glide plane. Dot: inversion centre.</dd>
            <dt>Symbols</dt><dd>n<sub>p</sub> is a screw axis: turn 360°/n and slide p/n of the lattice repeat (2₁: 180° and ½; 4₃: 90° and ¾). a, b, c: glide of half that axis; n: half a face diagonal; d: a quarter of a diagonal; e: two glides in one plane; g: any other glide vector.</dd>
            <dt>The moving molecule</dt><dd>A small chiral motif. The white copy stays put; the coloured copy follows the highlighted operation to the place where the crystal must have another copy, leaving its path behind. Watch whether it only turns (same hand) or comes out mirrored (other hand).</dd>
            <dt>Buttons below</dt><dd>One button per kind of element; ×N is how many are drawn in this cell, copies on faces, edges and corners included. Click one to stay on it. ▶ Play shows every kind in turn; ❚❚ Pause stops.</dd>
            <dt>View</dt><dd>Drag to turn the cell, scroll to zoom, right-drag to move it. Hover a ring on the left to preview another group; click to keep it.</dd>
          </dl>
        </div>
      )}
      <div className="sx-stage" ref={mountRef} />
      <div className="sx-cap" aria-live="polite">
        {ex ? (<><b>{ob(ex.head)}</b><span>{ob(ex.body)}</span></>) : (<><b>Only lattice translations</b><span>{obs('P1')} has no rotation, mirror or inversion: every copy of the motif is a pure lattice translate.</span></>)}
      </div>
      <div className="sx-chips">
        {classes.map((c, i) => (
          <button key={c.cls} className={`sx-chip ${i === fi ? 'on' : ''} ${isG(c.kind) ? 'g' : 'p'}`} onClick={() => { setFocus(i); setTour(false); t0.current = performance.now(); }} title={`${c.symbol} — ${chipMeaning(c)} ×${c.count} drawn in this cell (copies on faces, edges and corners included).`}>
            <Glyph kind={c.kind} />
            <span className="s">{ob(c.symbol)}</span>
            <small>×{c.count}</small>
          </button>
        ))}
        {classes.length > 0 && <button className={`sx-q sx-q-chips ${chipHelp ? 'on' : ''}`} onClick={() => setChipHelp(!chipHelp)} aria-expanded={chipHelp} aria-label="What these buttons mean" title="What these buttons mean">?</button>}
        {classes.length > 0 && <button className={`sx-tour ${tour ? 'on' : ''}`} onClick={() => { setTour(!tour); t0.current = performance.now(); }}title={tour ? 'Pause: stay on this element' : 'Play every element in turn'}>{tour ? '❚❚ Pause' : '▶ Play'}</button>}
        {chipHelp && classes.length > 0 && (
          <div className="sx-pop" role="dialog" aria-label="What these buttons mean">
            <button className="sx-x" onClick={() => setChipHelp(false)} aria-label="Close">×</button>
            <h4>The buttons, for {obs(sg.hmPretty)}</h4>
            <p>Symbol of the element, then ×N: how many of them are drawn in this cell (copies on faces, edges and corners count too, so this is not the group order). Click one to watch only that kind.</p>
            <ul>
              {classes.map((c) => (
                <li key={c.cls}><Glyph kind={c.kind} /><b>{ob(c.symbol)}</b><small>×{c.count}</small><span>{ob(chipMeaning(c))}</span></li>
              ))}
            </ul>
            <p className="sx-pop-f">Purple: kept in the point group P. Coral: carries a translation, only in the space group G.</p>
          </div>
        )}
      </div>
      <p className="sx-key">
        <i className="kp" /> kept in P{nP ? '' : ' (none here)'} <i className="kg" /> screw / glide, only in G{nG ? '' : ' (none here)'} <i className="kh" /> lattice
      </p>
    </section>
  );
}

/** one-line meaning of a button, for the "?" next to the buttons */
function chipMeaning(c: ElClass): string {
  const n = c.n;
  switch (c.kind) {
    case 'rotation': return `${n}-fold rotation axis: turn by ${360 / n}°.`;
    case 'screw': {
      const p = [...'₀₁₂₃₄₅'].indexOf(c.symbol.slice(-1));
      return `screw axis: turn by ${360 / n}° and slide ${p}/${n} of the repeat along the axis (subscript ${p} = the slide).`;
    }
    case 'rotoinversion': return `rotoinversion axis: turn by ${360 / n}°, then invert through the dot on the axis.`;
    case 'inversion': return 'inversion centre: every point goes through it to the opposite side.';
    case 'mirror': return 'mirror plane: reflect.';
    default: {
      const s = c.symbol;
      const w = s === 'n' ? 'half a face diagonal' : s === 'd' ? 'a quarter of a diagonal' : s === 'e' ? 'two different glides share the plane' : s === 'g' ? 'a glide vector off the cell axes' : `half the ${s} repeat`;
      return `glide plane: reflect, then slide (${w}).`;
    }
  }
}

function Glyph({ kind }: { kind: ElKind }) {
  const c = colOf(kind);
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      {kind === 'rotation' && <line x1="8" y1="1" x2="8" y2="15" stroke={c} strokeWidth="2.4" />}
      {kind === 'screw' && <line x1="8" y1="1" x2="8" y2="15" stroke={c} strokeWidth="2.4" strokeDasharray="3 2.4" />}
      {kind === 'rotoinversion' && <><line x1="8" y1="1" x2="8" y2="15" stroke={c} strokeWidth="2.4" /><circle cx="8" cy="8" r="3" fill={C.ink} /></>}
      {kind === 'inversion' && <circle cx="8" cy="8" r="3.6" fill={c} />}
      {kind === 'mirror' && <rect x="2" y="3.5" width="12" height="9" fill={c} fillOpacity=".3" stroke={c} strokeWidth="1.4" />}
      {kind === 'glide' && <rect x="2" y="3.5" width="12" height="9" fill={c} fillOpacity=".3" stroke={c} strokeWidth="1.4" strokeDasharray="2.6 1.8" />}
    </svg>
  );
}
