import { pc, pcRGB } from '../lib/palette.ts';
import { More } from '../components/More.tsx';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ob, obHtml, obs } from '../lib/ob.tsx';
import * as THREE from 'three';
import type { SpaceGroupEntry } from '../crystallography/types.ts';
import { groupModel, schematicCell } from '../lib/model.ts';
import {
  buildReflections, completeness, onDetector, DET_HALF_H, DET_HALF_W, gonio, measure, recordedDirs, presets, presetDet, randomOrientation, START_RUNS, type Run,
} from '../lib/strategy.ts';
import { clearGroup, COL, label, line, useScene } from '../three/useScene.ts';
import { Check, Field, Seg, SgBig, SgPicker, SimShell } from '../components/SimShell.tsx';
import { EXAMPLES } from '../data/examples.ts';
import { SPACE_GROUP_BY_NUMBER } from '../crystallography/spaceGroups230.ts';

type G = 'P' | 'L' | 'H';
/** reflection colours: hue and lightness kept far apart so they read on the ivory page and through the glass shells */
const DOT_LIGHT = { meas: '#2e333b', eq: '#8b929d', miss: '#d3d7dd', hit: '#e08a00' }; // neutral data colours; amber = diffracting now. H/L/P/G hues are reserved for the groups
const DOT_DARK = { meas: '#e8edf2', eq: '#9aafc5', miss: '#667589', hit: '#ffe08a' };
const SC_LIGHT = { axis: '#6d7580', origin: '#101923', ewald: '#c27a00', lim: '#7d8591', res: '#2e333b', out: '#b86e00', ray: '#7c8490', fadeOut: '#d3d8df', paper: '#f4f5f7' };
const SC_DARK = { axis: pc('#8b94a3'), origin: pc('#eef0f3'), ewald: '#56cfe1', lim: '#8996ac', res: '#bda1ed', out: pc('#ffb547'), ray: pc('#8b94a3'), fadeOut: pc('#3a4049'), paper: pc('#0b0d10') };
let DOT = DOT_LIGHT;
let SC = SC_LIGHT;
const D2R = Math.PI / 180;
const MAX_SPOTS = 600;
const MAX_RAYS = 120;
let nextId = 1;
const withIds = (runs: Omit<Run, 'id'>[]) => runs.map((r) => ({ ...r, id: nextId++ }));

export function StrategySim({ sg, setSg, dark = false }: { sg: SpaceGroupEntry; setSg: (s: SpaceGroupEntry) => void; dark?: boolean }) {
  DOT = dark ? DOT_DARK : DOT_LIGHT;
  SC = dark ? SC_DARK : SC_LIGHT;
  const [scale, setScale] = useState(100);
  const [compact, setCompact] = useState(() => matchMedia('(max-width: 900px)').matches);
  useEffect(() => {
    const media = matchMedia('(max-width: 900px)');
    const update = () => setCompact(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const { mountRef, ctx } = useScene(8.5);
  // a built-in CIF example supplies a real cell; it stays active only while its space group is selected
  const [exId, setExId] = useState<string | null>(null);
  const ex = EXAMPLES.find((e) => e.id === exId && e.sgNumber === sg.number) ?? null;
  const m = useMemo(() => groupModel(sg, ex?.cell ?? schematicCell(sg)), [sg, ex]);
  const pickExample = (id: string) => {
    const e = EXAMPLES.find((x) => x.id === id);
    if (!e) return;
    const target = SPACE_GROUP_BY_NUMBER.get(e.sgNumber);
    if (target) setSg(target);
    setExId(id);
  };
  const [lambda, setLambda] = useState(1.5418);
  const [dmin, setDmin] = useState(1.0);
  const [seed, setSeed] = useState(7);
  const [runs, setRuns] = useState<Run[]>(() => withIds(START_RUNS));
  const [preset, setPreset] = useState<string | null>(null);
  const [sel, setSel] = useState(0);
  const [t, setT] = useState(0.5);
  const [playing, setPlaying] = useState(false);
  const [view, setView] = useState<'lab' | 'crystal'>('lab');
  const [grp, setGrp] = useState<G>('L');
  const [showMissing, setShowMissing] = useState(true);
  const [showEwald, setShowEwald] = useState(true);
  const [showLim, setShowLim] = useState(true);
  const [showRes, setShowRes] = useState(true);
  const [tab, setTab] = useState<'runs' | 'setup'>('runs');
  const detCv = useRef<HTMLCanvasElement | null>(null);
  // keyboard: space plays / pauses, arrow keys step the sweep
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') { e.preventDefault(); setPlaying((p) => !p); }
      else if (e.key === 'ArrowRight') { setPlaying(false); setT((x) => Math.min(1, x + 0.01)); }
      else if (e.key === 'ArrowLeft') { setPlaying(false); setT((x) => Math.max(0, x - 0.01)); }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const U = useMemo(() => randomOrientation(seed * 7919 + 13), [seed]);
  const refl = useMemo(() => buildReflections(m, dmin, U), [m, dmin, U]);
  const PRESETS = useMemo(() => presets(lambda, dmin), [lambda, dmin]);
  const pDet = presetDet(lambda, dmin);
  const perRun = useMemo(() => runs.map((r) => measure(refl, r, lambda)), [refl, runs, lambda]);
  const counts = useMemo(() => {
    const c = new Uint16Array(refl.length);
    perRun.forEach((pr) => pr.forEach((v, i) => { c[i] += v; }));
    return c;
  }, [perRun, refl]);
  const comp = useMemo(() => ({ P: completeness(refl, counts, 'P'), L: completeness(refl, counts, 'L'), H: completeness(refl, counts, 'H') }), [refl, counts]);
  // fraction of unique reflections inside the limiting sphere (|g| ≤ 2/λ): the best completeness this λ allows
  const reach = useMemo(() => {
    const f = (g: G) => {
      const all = new Set<string>(), ok = new Set<string>();
      for (const r of refl) { all.add(r.ids[g]); if (r.g0.length() <= 2 / lambda) ok.add(r.ids[g]); }
      return all.size ? ok.size / all.size : 1;
    };
    return { P: f('P'), L: f('L'), H: f('H') };
  }, [refl, lambda]);
  const totalDeg = runs.reduce((s, r) => s + (r.end - r.start), 0);

  const run = runs[Math.min(sel, runs.length - 1)];
  const angle = run ? run.start + t * (run.end - run.start) : 0;
  const cur = run
    ? run.axis === 'omega' ? { omega: angle, chi: run.chi, phi: run.phi } : { omega: run.omega, chi: run.chi, phi: angle }
    : { omega: 0, chi: 0, phi: 0 };
  const runRef = useRef(run);
  runRef.current = run;

  // Absolute reciprocal-space scale: the same number of scene units per Å⁻¹ for every λ and dmin,
  // so the Ewald sphere (r = 1/λ) changes with λ and the resolution sphere (r = 1/dmin) changes with dmin.
  const S = 1.1; // scene units per Å⁻¹
  const RE = S / lambda; // Ewald sphere radius in scene units

  // play animation
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      setT((x) => {
        // sweep at a steady 6° per second of scan angle
        const span = Math.max(1, (runRef.current?.end ?? 1) - (runRef.current?.start ?? 0));
        const nx = x + (dt * 6) / span;
        return nx > 1 ? 0 : nx;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  // ---------- scene graph ----------
  const groups = useRef<{ lab: THREE.Group; xtal: THREE.Group; det: THREE.Group; spots: THREE.InstancedMesh; rays: THREE.LineSegments; inst?: THREE.InstancedMesh } | null>(null);
  /** detector geometry in lab coordinates, shared with the per-frame spot projection */
  const detRef = useRef<{ c0: THREE.Vector3; n: THREE.Vector3; e1: THREE.Vector3; e2: THREE.Vector3; dist: number; hw: number; hh: number } | null>(null);
  const DET_GAP = 1.0; // scene units between the resolution sphere and the detector
  // The detector sits outside both the limiting sphere (r = 2/λ about 000) and the resolution sphere.
  // Measured from the Ewald-sphere centre, which is 1/λ from 000, they reach out to 3/λ and 1/λ + 1/dmin.
  const detDist = Math.max(3 * RE, RE + S * Math.max(1, 1 / dmin)) + DET_GAP;
  const beyond = 1 / dmin > 2 / lambda; // resolution sphere pokes out of the limiting sphere
  useEffect(() => {
    if (!ctx) return;
    const lab = new THREE.Group();
    const xtal = new THREE.Group();
    // detector spots and diffracted rays live in their own lab-fixed group (not cleared with the furniture)
    const det = new THREE.Group();
    const spots = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 18), new THREE.MeshBasicMaterial({ color: DOT.hit, transparent: true, side: THREE.DoubleSide, depthWrite: false }), MAX_SPOTS);
    spots.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    spots.setColorAt(0, new THREE.Color(DOT.hit)); // allocate per-instance colours before the first draw
    spots.count = 0;
    spots.frustumCulled = false;
    const rayGeo = new THREE.BufferGeometry();
    rayGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MAX_RAYS * 6), 3));
    rayGeo.setDrawRange(0, 0);
    const rays = new THREE.LineSegments(rayGeo, new THREE.LineBasicMaterial({ color: '#ff9566', transparent: true, opacity: 0.8 }));
    rays.frustumCulled = false;
    det.add(spots, rays);
    ctx.root.add(lab, xtal, det);
    groups.current = { lab, xtal, det, spots, rays };
    return () => { clearGroup(lab); clearGroup(xtal); clearGroup(det); ctx.root.remove(lab, xtal, det); groups.current = null; };
  }, [ctx]);

  // keep everything in view: a longer wavelength gives a smaller Ewald sphere and detector
  // Default view: beam enters from the left (+x points right on screen), ω axis (z) up, seen from above and in front,
  // so the detector arm swinging from 2θ = 0 (right) to the preset 2θ = 75° (behind) stays clear of the spheres.
  const firstView = useRef(true);
  useEffect(() => {
    if (!ctx) return;
    // centre between the beam entry (left of the Ewald sphere) and a detector at 2θ = 0 (right)
    // centre on the region swept by the detector arm (2θ from 0 to ~75°) as well as the spheres
    ctx.controls.target.set(0.15 * RE, 0, -0.1 * RE);
    const dir = firstView.current
      ? new THREE.Vector3(-0.32, -1, 0.36).normalize()
      : ctx.camera.position.clone().sub(ctx.controls.target).normalize();
    firstView.current = false;
    // the completeness panel and detector frame sit on the right, so move the scene a little to the left
    const right = new THREE.Vector3().crossVectors(dir.clone().negate(), new THREE.Vector3(0, 0, 1)).normalize();
    if (!compact) ctx.controls.target.addScaledVector(right, 1.4 * RE);
    const span = 5 * RE + 1.2; // beam entry to the far side of the limiting sphere; the detector is drawn as a 2D frame, not in 3D
    ctx.camera.position.copy(ctx.controls.target).addScaledVector(dir, (dark ? 1.68 : 1.95) * span + 1);
    ctx.controls.update();
  }, [ctx, RE, detDist, dark, compact]);

  const limRef = useRef<THREE.Object3D | null>(null);
  const resRef = useRef<THREE.Object3D | null>(null);
  // lab furniture: beam, Ewald sphere, ω axis, detector
  useEffect(() => {
    const gr = groups.current;
    if (!ctx || !gr) return;
    clearGroup(gr.lab);
    const L = gr.lab;
    const beamFrom = -2 * RE - 1.2;
    // direct beam: on through the origin and out past the limiting sphere (the detector itself is the 2D frame)
    const beamTo = 2 * RE + 1.4;
    L.add(line([new THREE.Vector3(beamFrom, 0, 0), new THREE.Vector3(beamTo, 0, 0)], dark ? pc('#ffb547') : COL.beam, 0.9));
    const bl = label(compact ? 'X-ray →' : 'X-ray beam →', 'lbl lbl-axis'); bl.position.set(beamFrom + (compact ? 0.95 : 0.4), 0, compact ? 0.55 : 0.14); L.add(bl);
    const zA = Math.max(2.6, RE + 0.6);
    L.add(line([new THREE.Vector3(0, 0, -zA), new THREE.Vector3(0, 0, zA)], SC.axis, 0.9));
    const wl = label('ω axis', 'lbl lbl-axis'); wl.position.set(0, 0, zA + 0.15); L.add(wl);
    // origin of reciprocal space = where the crystal's 000 point sits on the Ewald sphere
    const o = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshBasicMaterial({ color: SC.origin }));
    L.add(o);
    const ol = label('000', 'lbl lbl-axis'); ol.position.set(0.12, 0, -0.16); L.add(ol);
    if (showEwald) {
      // glass shell with a bright rim, like the other two spheres, so it no longer reads as a solid grey disc over them
      const ew = new THREE.Mesh(new THREE.SphereGeometry(RE, 96, 64), new THREE.ShaderMaterial({
        uniforms: { col: { value: new THREE.Color(SC.ewald) } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
        fragmentShader: 'uniform vec3 col; varying vec3 vN; varying vec3 vV; void main(){ float rim = pow(1.0-abs(dot(normalize(vN),normalize(vV))), 2.2); gl_FragColor = vec4(col, 0.065 + 0.52*rim); }',
        transparent: true, depthWrite: false, side: THREE.FrontSide,
      }));
      ew.position.set(-RE, 0, 0);
      L.add(ew);
      const eq = new THREE.Mesh(new THREE.RingGeometry(RE - 0.012, RE + 0.012, 160), new THREE.MeshBasicMaterial({ color: SC.ewald, transparent: true, opacity: 0.95, side: THREE.DoubleSide }));
      eq.position.set(-RE, 0, 0);
      L.add(eq);
      // centre of the Ewald sphere and the incident wave vector k0 (length 1/λ) ending at 000
      const ec = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: SC.ewald }));
      ec.position.set(-RE, 0, 0);
      L.add(ec);
      const kl = label('k₀', 'lbl lbl-axis'); kl.position.set(-RE / 2, 0, 0.16); L.add(kl);
    }
    // limiting sphere: centred on 000, r = 2/λ (θ = 90°); nothing outside it can ever reach the Ewald sphere.
    // Drawn as a faint glass shell plus ONE dashed outline that always faces the camera (no criss-crossing rings).
    limRef.current = null;
    if (showLim) {
      const RL = 2 * RE;
      const shell = new THREE.Mesh(new THREE.SphereGeometry(RL, 96, 64), new THREE.ShaderMaterial({
        uniforms: { col: { value: new THREE.Color(SC.lim) } },
        vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
        fragmentShader: 'uniform vec3 col; varying vec3 vN; varying vec3 vV; void main(){ float rim = pow(1.0-abs(dot(normalize(vN),normalize(vV))), 3.0); gl_FragColor = vec4(col, 0.015 + 0.22*rim); }',
        transparent: true, depthWrite: false, side: THREE.FrontSide,
      }));
      L.add(shell);
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 200; k++) { const t = (k / 200) * Math.PI * 2; pts.push(new THREE.Vector3(RL * Math.cos(t), RL * Math.sin(t), 0)); }
      const outline = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: SC.lim, transparent: true, opacity: 0.85, dashSize: RL * 0.045, gapSize: RL * 0.03 }));
      outline.computeLineDistances();
      L.add(outline);
      limRef.current = outline;
    }
    // detector panel, well outside the Ewald sphere
    detRef.current = null;
    if (run) {
      const dist = detDist;
      const a = run.det2t * D2R;
      const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), 0);
      const w = 2 * dist * Math.tan(DET_HALF_W * D2R);
      const h = 2 * dist * Math.tan(DET_HALF_H * D2R);
      // not drawn in 3D: at its true angular size the panel hides the spheres; spots go to the 2D detector frame instead
      detRef.current = {
        c0: new THREE.Vector3(-RE, 0, 0), n: dir, dist, hw: w / 2, hh: h / 2,
        e1: new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), e2: new THREE.Vector3(0, 0, 1),
      };
    }
  }, [ctx, run?.det2t, run?.id, showEwald, showLim, RE, lambda, detDist, compact]);

  // crystal: reciprocal points, resolution sphere, axes
  useEffect(() => {
    const gr = groups.current;
    if (!ctx || !gr) return;
    clearGroup(gr.xtal);
    const X = gr.xtal;
    const out = 1 / dmin > 2 / lambda;
    // resolution sphere: no wireframe, just a faint glass shell (bright rim) and one outline facing the camera
    const rCol = new THREE.Color(out ? SC.out : SC.res);
    const RR = S / dmin;
    const res = new THREE.Mesh(new THREE.SphereGeometry(RR, 96, 64), new THREE.ShaderMaterial({
      uniforms: { col: { value: rCol } },
      vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 col; varying vec3 vN; varying vec3 vV; void main(){ float rim = pow(1.0-abs(dot(normalize(vN),normalize(vV))), 2.5); gl_FragColor = vec4(col, 0.03 + 0.3*rim); }',
      transparent: true, depthWrite: false, side: THREE.FrontSide,
    }));
    resRef.current = null;
    if (showRes) X.add(res);
    if (showRes) {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 200; k++) { const t = (k / 200) * Math.PI * 2; pts.push(new THREE.Vector3(RR * Math.cos(t), RR * Math.sin(t), 0)); }
      const ring = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: rCol, transparent: true, opacity: 0.9 }));
      X.add(ring);
      resRef.current = ring;
    }
    for (const [h, name] of [[[1, 0, 0], 'a*'], [[0, 1, 0], 'b*'], [[0, 0, 1], 'c*']] as [[number, number, number], string][]) {
      const q = new THREE.Vector3(...m.basis.hklToRecipCart(h)).applyMatrix3(U).normalize().multiplyScalar(S / dmin * 1.08);
      X.add(line([new THREE.Vector3(), q], SC.ray, 0.5));
      const lb = label(name, 'lbl lbl-axis'); lb.position.copy(q.clone().multiplyScalar(1.05)); X.add(lb);
    }
    const inst = new THREE.InstancedMesh(refl.length > 5000 ? new THREE.SphereGeometry(1, 6, 4) : new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial(), refl.length);
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    X.add(inst);
    gr.inst = inst;
  }, [ctx, refl, S, dmin, m, U, lambda, showRes]);

  // colours by status (static part); flashing handled per frame
  const status = useMemo(() => {
    const got = comp[grp].gotSet;
    return refl.map((r, i) => (counts[i] > 0 ? 2 : got.has(r.ids[grp]) ? 1 : 0));
  }, [refl, counts, comp, grp]);

  const R = useMemo(() => gonio(cur.omega, cur.chi, cur.phi), [cur.omega, cur.chi, cur.phi]);
  // dense reciprocal lattices (small dmin) get smaller points so the picture stays readable
  const ptScale = Math.min(1, Math.max(0.4, dmin));
  // reflections already recorded in this run up to the current angle (so a paused / scrubbed / freshly opened run shows its frame)
  const histAngle = Math.round(angle * 2) / 2;
  const hist = useMemo(() => (run ? recordedDirs(refl, run, lambda, histAngle) : []), [refl, run, lambda, histAngle]);
  const stateRef = useRef({ R, status, S, RE, view, showMissing, refl, ptScale, lambda, dmin, hist });
  stateRef.current = { R, status, S, RE, view, showMissing, refl, ptScale, lambda, dmin, hist };

  useEffect(() => {
    if (!ctx) return;
    const M4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const qI = new THREE.Quaternion();
    const one = new THREE.Vector3();
    const p = new THREE.Vector3();
    const c = new THREE.Color();
    const cMeas = new THREE.Color();
    const cEq = new THREE.Color();
    const cMiss = new THREE.Color(DOT.miss);
    const cHit = new THREE.Color(DOT.hit);
    const cOut = new THREE.Color(SC.fadeOut);
    const cPaper = new THREE.Color(SC.paper);
    const lab = new THREE.Vector3();
    const hit = new THREE.Vector3();
    const rel = new THREE.Vector3();
    const R4 = new THREE.Matrix4();
    const centre = new THREE.Vector3();
    // detector spots: reflection index -> { hit point on the detector, remaining glow 0..1 }
    const glow = new Map<number, { u: number; v: number; life: number }>();
    let lastRefl: unknown = null;
    const dvec = new THREE.Vector3();
    const rayEnd = new THREE.Vector3();
    let lastT = 0;
    let lastKey = '';
    let lastHist: unknown = null;
    const f = (now: number) => {
      const gr = groups.current;
      const st = stateRef.current;
      if (!gr || !gr.inst) return;
      const dt = lastT ? Math.min(0.1, (now - lastT) / 1000) : 0;
      lastT = now;
      centre.set(-st.RE, 0, 0);
      const det = detRef.current;
      // a new detector position, wavelength, d_min or crystal wipes the old spots (they never fully fade, so stale ones
      // from a shorter d_min or another λ would otherwise sit outside the current 2θmax ring)
      const key = (det ? `${det.n.x.toFixed(4)},${det.n.y.toFixed(4)},${det.dist.toFixed(3)}` : 'none') + `|${st.lambda}|${st.dmin}`;
      if (key !== lastKey || st.refl !== lastRefl) { glow.clear(); lastKey = key; lastRefl = st.refl; lastHist = null; }
      if (det && st.hist !== lastHist) {
        lastHist = st.hist;
        // drop faded spots, then lay down everything recorded so far in this run (bright, freshly recorded spots are kept)
        for (const [i, g] of glow) if (g.life <= 0.221) glow.delete(i);
        for (const h of st.hist) {
          if (!onDetector(h.d.x, h.d.y, h.d.z, Math.atan2(det.n.y, det.n.x) / D2R)) continue;
          const ca = h.d.dot(det.n);
          rel.copy(h.d).multiplyScalar(det.dist / ca).addScaledVector(det.n, -det.dist);
          const u = rel.dot(det.e1) / det.hw, v = rel.dot(det.e2) / det.hh;
          if (!glow.has(h.i)) glow.set(h.i, { u, v, life: 0.22 });
        }
      }
      const rayPos = gr.rays.geometry.getAttribute('position') as THREE.BufferAttribute;
      let nRay = 0;
      R4.setFromMatrix3(st.R);
      const rLim2 = 4 * st.RE * st.RE; // limiting sphere radius² (scene units)
      const k = st.ptScale;
      q.setFromRotationMatrix(R4);
      if (st.view === 'lab') { gr.xtal.quaternion.copy(q); gr.lab.quaternion.copy(qI); }
      else { gr.xtal.quaternion.copy(qI); gr.lab.quaternion.copy(q.clone().invert()); }
      if (limRef.current) limRef.current.quaternion.copy(gr.lab.quaternion).invert().multiply(ctx.camera.quaternion);
      if (resRef.current) resRef.current.quaternion.copy(gr.xtal.quaternion).invert().multiply(ctx.camera.quaternion);
      cMeas.set(DOT.meas);
      cEq.set(DOT.eq);
      const inst = gr.inst;
      for (let i = 0; i < st.refl.length; i++) {
        p.copy(st.refl[i].g0).multiplyScalar(st.S);
        // outside the limiting sphere (|g| > 2/λ): can never touch the Ewald sphere
        if (p.lengthSq() > rLim2) {
          const so = st.showMissing ? 0.013 * k : 0.0001;
          one.set(so, so, so);
          M4.compose(p, qI, one);
          inst.setMatrixAt(i, M4);
          inst.setColorAt(i, cOut);
          continue;
        }
        lab.copy(p).applyMatrix3(st.R);
        const onSphere = Math.abs(lab.distanceTo(centre) - st.RE) < 0.03;
        const s0 = st.status[i];
        let s = (s0 === 2 ? 0.028 : s0 === 1 ? 0.022 : st.showMissing ? 0.015 : 0.0001) * k;
        c.copy(s0 === 2 ? cMeas : s0 === 1 ? cEq : cMiss);
        if (onSphere) {
          s = 0.05 * Math.max(0.6, k);
          c.copy(cHit);
          // diffracted beam: from the Ewald-sphere centre through the reflection, out to the detector plane
          if (det) {
            dvec.copy(lab).sub(det.c0).normalize();
            const cosA = dvec.dot(det.n);
            if (cosA > 0.05) {
              hit.copy(det.c0).addScaledVector(dvec, det.dist / cosA);
              rel.copy(hit).sub(det.c0).addScaledVector(det.n, -det.dist);
              if (Math.abs(rel.dot(det.e1)) <= det.hw && Math.abs(rel.dot(det.e2)) <= det.hh) {
                const u = rel.dot(det.e1) / det.hw, v = rel.dot(det.e2) / det.hh;
                const g = glow.get(i);
                if (g) { g.u = u; g.v = v; g.life = 1; } else glow.set(i, { u, v, life: 1 });
                if (nRay < MAX_RAYS) {
                  rayPos.setXYZ(2 * nRay, det.c0.x, det.c0.y, det.c0.z);
                  rayEnd.copy(det.c0).addScaledVector(dvec, 3.4 * st.RE);
                  rayPos.setXYZ(2 * nRay + 1, rayEnd.x, rayEnd.y, rayEnd.z);
                  nRay++;
                }
              }
            }
          }
        }
        one.set(s, s, s);
        M4.compose(p, qI, one);
        inst.setMatrixAt(i, M4);
        inst.setColorAt(i, c);
      }
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;

      // detector frame: spots glow when recorded and fade over ~2 s
      gr.det.quaternion.copy(gr.lab.quaternion);
      gr.rays.geometry.setDrawRange(0, nRay * 2);
      rayPos.needsUpdate = true;
      gr.spots.count = 0;
      // 2D detector frame: spots flash when recorded, then stay faintly so the pattern builds up during a run
      const cv = detCv.current;
      const dc = cv?.getContext('2d');
      if (cv && dc) {
        const Wc = cv.width, Hc = cv.height, kq = Wc / 460;
        const detFill = getComputedStyle(document.documentElement).getPropertyValue('--st-vp-solid').trim() || '#18293b';
        dc.fillStyle = detFill; dc.fillRect(0, 0, Wc, Hc);
        const X = (u: number) => Wc / 2 + u * (Wc / 2 - 6), Y = (v: number) => Hc / 2 - v * (Hc / 2 - 6);
        if (det) {
          // resolution rings: cones of constant 2θ (constant d) around the beam, projected like the spots and labelled in Å;
          // the dashed amber ring is the chosen d_min (2θmax)
          const ringDs = [5, 3, 2, 1.5, 1.2, 1, 0.9, 0.8, 0.7, 0.6].filter((d) => d > st.dmin + 0.04 && st.lambda / (2 * d) < 1);
          const rings: [number, boolean][] = [...ringDs.map((d) => [d, false] as [number, boolean])];
          if (st.lambda / (2 * st.dmin) < 1) rings.unshift([st.dmin, true]); // first, so its label wins any overlap
          dc.font = `600 ${16 * kq}px Inter, system-ui, sans-serif`; dc.textAlign = 'center'; dc.textBaseline = 'bottom';
          const placed: [number, number, number][] = [];
          for (const [d, isMin] of rings) {
            const tt = 2 * Math.asin(st.lambda / (2 * d));
            if (isMin) { dc.setLineDash([5 * kq, 5 * kq]); dc.strokeStyle = 'rgba(224,176,90,.85)'; dc.lineWidth = 1.6 * kq; }
            else { dc.setLineDash([]); dc.strokeStyle = 'rgba(255,255,255,.22)'; dc.lineWidth = 1 * kq; }
            dc.beginPath();
            let pen = false, lx = 0, ly = 0, best = 9;
            for (let j = 0; j <= 240; j++) {
              const ph = (j / 240) * 2 * Math.PI;
              dvec.set(Math.cos(tt), Math.sin(tt) * Math.cos(ph), Math.sin(tt) * Math.sin(ph));
              const ca = dvec.dot(det.n);
              if (ca <= 0.05) { pen = false; continue; }
              rel.copy(dvec).multiplyScalar(det.dist / ca).addScaledVector(det.n, -det.dist);
              const u = rel.dot(det.e1) / det.hw, v = rel.dot(det.e2) / det.hh;
              const x = X(u), y = Y(v);
              if (pen) dc.lineTo(x, y); else { dc.moveTo(x, y); pen = true; }
              // label where the ring is nearest the panel's horizontal midline (offset upward), inside the panel
              const score = Math.abs(v - 0.06) + (u > 0.93 || u < -0.93 ? 5 : 0);
              if (Math.abs(u) <= 1 && Math.abs(v) <= 0.95 && score < best) { best = score; lx = x; ly = y; }
            }
            dc.stroke(); dc.setLineDash([]);
            if (best < 5) {
              const txt = isMin ? `dmin ${d.toFixed(2)} Å` : `${d.toFixed(d < 2 ? 1 : 0)} Å`;
              const tw = dc.measureText(txt).width + 8 * kq;
              // skip a ring label that would overlap one already drawn (d_min is drawn first, so it always keeps its label)
              if (!isMin && placed.some(([px, py, pw]) => Math.abs(px - lx) < (pw + tw) / 2 + 4 * kq && Math.abs(py - ly) < 18 * kq)) continue;
              placed.push([lx, ly, tw]);
              dc.fillStyle = 'rgba(14,18,24,.88)'; dc.fillRect(lx - tw / 2, ly - 22 * kq, tw, 20 * kq);
              dc.fillStyle = isMin ? 'rgba(255,212,126,1)' : 'rgba(245,247,250,.88)';
              dc.fillText(txt, lx, ly - 3 * kq);
            }
          }
          // direct beam / beam stop
          const cb = det.n.x;
          if (cb > 0.05) {
            rel.set(1, 0, 0).multiplyScalar(det.dist / cb).addScaledVector(det.n, -det.dist);
            const bu = rel.dot(det.e1) / det.hw, bv = rel.dot(det.e2) / det.hh;
            if (Math.abs(bu) <= 1 && Math.abs(bv) <= 1) {
              dc.fillStyle = '#000'; dc.strokeStyle = 'rgba(255,255,255,.4)'; dc.lineWidth = 1;
              dc.beginPath(); dc.arc(X(bu), Y(bv), 9 * kq, 0, 7); dc.fill(); dc.stroke();
            }
          }
        }
        dc.globalCompositeOperation = 'lighter';
        const spotScale = kq * (cv.clientWidth < 250 ? 1.65 : 1);
        for (const g of glow.values()) {
          g.life = Math.max(0.22, g.life - dt / 1.6);
          const x = X(g.u), y = Y(g.v);
          if (g.life > 0.25) {
            // diffracting now: amber spot with a glow, fading out over ~1.5 s
            const r = (3.4 + 3.4 * g.life) * spotScale;
            const gg = dc.createRadialGradient(x, y, 0, x, y, r * 4);
            gg.addColorStop(0, `rgba(255,170,90,${0.85 * g.life})`); gg.addColorStop(1, 'rgba(255,90,30,0)');
            dc.fillStyle = gg; dc.beginPath(); dc.arc(x, y, r * 4, 0, 7); dc.fill();
            dc.fillStyle = `rgba(255,${(190 + 40 * g.life) | 0},${(120 + 60 * g.life) | 0},1)`;
            dc.beginPath(); dc.arc(x, y, r, 0, 7); dc.fill();
          } else {
            // recorded earlier in this run: small neutral grey dot, no glow
            dc.fillStyle = 'rgba(150,158,170,.85)';
            dc.beginPath(); dc.arc(x, y, 2.6 * spotScale, 0, 7); dc.fill();
          }
        }
        dc.globalCompositeOperation = 'source-over';
      }
    };
    ctx.onFrame.add(f);
    return () => { ctx.onFrame.delete(f); };
  }, [ctx]);
  const grpColorRef = useRef(COL.L);
  const GC = dark ? { H: pc('#7fb2ff'), L: pc('#4fdcaa'), P: pc('#c99bff') } : { H: COL.H, L: COL.L, P: COL.P };
  grpColorRef.current = GC[grp];

  const upd = (i: number, patch: Partial<Run>) => { setPreset(null); setRuns((rs) => rs.map((r, k) => (k === i ? { ...r, ...patch } : r))); };
  const tthMax = lambda / (2 * dmin) < 1 ? (2 * Math.asin(lambda / (2 * dmin))) / D2R : null;
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

  const band = dark ? (
    <>
      <SgBig sg={sg} onChange={setSg} />
      <div className="sb-comp">
        <span className="sb-lbl">Completeness, the same data counted in</span>
        <div className="sb-comp-row">
          {(['H', 'L', 'P'] as G[]).map((g) => (
            <button key={g} className={`sb-cg ${g === grp ? 'on' : ''}`} style={{ ['--c' as string]: GC[g] }} onClick={() => setGrp(g)}>
              <span className="sb-cg-k"><b>{g}</b> {g === 'H' ? 'Lattice' : g === 'L' ? 'Laue' : 'Point'} <span className="mono">{obs(g === 'H' ? m.holoPretty : g === 'L' ? m.lauePretty : m.pgPretty)}</span></span>
              <span className="sb-cg-v">{(comp[g].c * 100).toFixed(1)}<small>%</small></span>
              <span className="cb-track"><span style={{ width: pct(comp[g].c) }} /></span>
            </button>
          ))}
          <div className="sb-cstats">
            <span><b>{comp[grp].got}</b>/{comp[grp].unique} unique in {grp}</span>
            <span>redundancy <b>{comp[grp].redundancy.toFixed(1)}</b></span>
            <span><b>{totalDeg}°</b> scanned</span>
          </div>
          {comp.H.got === comp.H.unique && comp.H.unique > 0 && comp.L.c < 0.99 && <p className="sb-warn">100% in H, only {pct(comp.L.c)} in L: a lattice-group strategy would stop too early.</p>}
        </div>
      </div>
    </>
  ) : undefined;

  const detector = (
            <div className="det-frame">
              <div className="df-head"><b>Detector frame</b><span>2θ = {run?.det2t ?? 0}°</span></div>
              <canvas ref={detCv} width={720} height={562} />
              <div className="df-key"><span><i className="dk-now" />diffracting now</span><span><i className="dk-old" />recorded earlier in this run</span></div>
              <div className="df-foot"><span><i className="df-ring" />2θ<sub>max</sub> = {tthMax === null ? '–' : `${tthMax.toFixed(0)}°`}{tthMax !== null && Math.abs(run?.det2t ?? 0) - DET_HALF_W > tthMax ? ', beyond the panel: no reflection can reach the detector here' : tthMax !== null && tthMax > Math.abs(run?.det2t ?? 0) + DET_HALF_W ? ', partly off panel' : ''}</span><span>±{DET_HALF_W}° × ±{DET_HALF_H}°</span></div>
            </div>
  );
  const playback = (
          <div className="sim-scrub">
            <button className="dbtn play" onClick={() => setPlaying(!playing)}>{playing ? '❚❚' : '▶'}</button>
            <div className="scrub-main">
              <div className="scrub-head">
                <span>Run {Math.min(sel, runs.length - 1) + 1} · {run?.axis === 'phi' ? 'φ' : 'ω'} = {angle.toFixed(0)}°</span>
                <span className="muted">ω {cur.omega.toFixed(0)}° · χ {cur.chi.toFixed(0)}° · φ {cur.phi.toFixed(0)}°</span>
              </div>
              <input type="range" min={0} max={1} step={0.001} value={t} onChange={(e) => { setPlaying(false); setT(Number(e.target.value)); }} />
            </div>
            <Seg<'lab' | 'crystal'> value={view} onChange={setView} options={[['lab', 'Lab frame'], ['crystal', 'Crystal frame']]} />
          </div>
  );
  return (
    <SimShell
      pageScale={compact ? 1 : scale / 100}
      bandTools={!compact && <div className="page-scale" role="group" aria-label="Page zoom">
        Page
        <button aria-label="Zoom page out" disabled={scale <= 75} onClick={() => setScale(scale - 5)}>−</button>
        <button title="Reset page zoom" onClick={() => setScale(100)}>{scale}%</button>
        <button aria-label="Zoom page in" disabled={scale >= 115} onClick={() => setScale(scale + 5)}>+</button>
      </div>}
      band={band}
      theme={dark ? 'dark' : undefined}
      title="Strategy & Completeness"
      subtitle="Ewald sphere, goniometer runs and completeness in the lattice, Laue and point group"
      canvas={<div className="scan-view"><div ref={mountRef} className="three" />{compact && <>{detector}{playback}</>}</div>}
      overlay={
        <>
          <div className="right-rail">
            {!compact && detector}
            {!dark && <div className="comp-hud">
              <div className="comp-head">Completeness <span className="muted">counted in</span></div>
              <div className="comp-big">
                {(['H', 'L', 'P'] as G[]).map((g) => (
                  <button key={g} className={`cb ${g === grp ? 'on' : ''}`} style={{ ['--c' as string]: GC[g] }} onClick={() => setGrp(g)}>
                    <span className="cb-k">{g === 'H' ? 'Lattice' : g === 'L' ? 'Laue' : 'Point'} <span className="mono">{obs(g === 'H' ? m.holoPretty : g === 'L' ? m.lauePretty : m.pgPretty)}</span></span>
                    <span className="cb-v">{(comp[g].c * 100).toFixed(1)}<small>%</small></span>
                    <span className="cb-track"><span style={{ width: pct(comp[g].c) }} /></span>
                  </button>
                ))}
              </div>
              <div className="orders">
                <span>{comp[grp].got}/{comp[grp].unique} unique</span>
                <span>redundancy {comp[grp].redundancy.toFixed(1)}</span>
                <span>{totalDeg}° scanned</span>
              </div>
              {comp.H.got === comp.H.unique && comp.H.unique > 0 && comp.L.c < 0.99 && (
                <p className="warn">100% in the lattice group, but only {pct(comp.L.c)} in the Laue group: a “Lattice group” strategy would stop here too early.</p>
              )}
            </div>}
            <div className="sphere-strip">
              <span className="ss-title">Spheres <span className="muted">click to show / hide</span></span>
              <button className={'ss ss-tog ss-ewald' + (showEwald ? '' : ' off')} onClick={() => setShowEwald(!showEwald)}><i /><span><b>Ewald</b> · r = 1/λ = {(1 / lambda).toFixed(2)} Å⁻¹<em>fixed in the lab, passes through 000</em></span></button>
              <button className={'ss ss-tog ss-res' + (beyond ? ' out' : '') + (showRes ? '' : ' off')} onClick={() => setShowRes(!showRes)}><i /><span><b>Resolution</b> · r = 1/d<sub>min</sub> = {(1 / dmin).toFixed(2)} Å⁻¹<em>{beyond ? 'outside the limiting sphere' : 'centred on 000, turns with the crystal'}</em></span></button>
              <button className={'ss ss-tog ss-lim' + (showLim ? '' : ' off')} onClick={() => setShowLim(!showLim)}><i /><span><b>Limiting</b> · r = 2/λ = {(2 / lambda).toFixed(2)} Å⁻¹<em>centred on 000, θ = 90°</em></span></button>
              <span className="ss-break" />
              <span className="ss ss-dot"><b style={{ background: DOT.meas }} />measured</span>
              <span className="ss ss-dot"><b style={{ background: DOT.eq }} />equivalent in {grp} measured</span>
              <span className="ss ss-dot"><b style={{ background: DOT.miss }} />missing</span>
              <span className="ss ss-dot"><b style={{ background: DOT.hit }} />on the Ewald sphere now</span>
            </div>
          </div>
          {!compact && playback}
        </>
      }
      controlsLeft
      guide={
        <>
          <p>Spheres drawn to the same Å⁻¹ scale. The <b style={{ color: SC.ewald }}>Ewald sphere</b> (radius 1/λ) is fixed in the lab: its centre sits 1/λ up-beam of the origin, and its surface passes through 000. Changing λ changes only this sphere. The resolution is d<sub>min</sub> (in Å, the smallest d-spacing you want); the <b style={{ color: SC.res }}>resolution sphere</b> is centred on 000 with radius 1/d<sub>min</sub> (Å⁻¹) and holds every reflection with d ≥ d<sub>min</sub>. It turns with the crystal, and changing d<sub>min</sub> changes only this sphere.</p>
          <p>The crystal sits at the centre of the Ewald sphere, where the diffracted rays start; its reciprocal lattice rotates with it about the origin 000, which lies on the sphere. The beam runs along x. The ω axis is drawn through 000: the reciprocal lattice turns about that line, which is parallel to the goniometer axis through the crystal. A reflection is recorded when its reciprocal-lattice point crosses the Ewald sphere during a run <i>and</i> the diffracted ray hits the detector.</p>
          <p>The resolution sphere must fit inside the dashed <b style={{ color: SC.lim }}>limiting sphere</b> (radius 2/λ, θ = 90°): 1/d<sub>min</sub> ≤ 2/λ, i.e. d<sub>min</sub> ≥ λ/2. Points outside it can never touch the Ewald sphere, whatever the rotation.</p>
          <p>Edit the runs below and watch the points change colour. The three bars count the <b>same</b> measurements as unique reflections in the lattice group, Laue group and point group.</p>
          <p>Press ▶ to sweep the selected run; orange points are diffracting at that moment, and their beams end as spots on the detector. Switch to <b>Crystal frame</b> to judge coverage of the sphere.</p>
        </>
      }
    >
      <div className="side-tabs">
        <button className={tab === 'setup' ? 'on' : ''} onClick={() => setTab('setup')}>Crystal &amp; beam</button>
        <button className={tab === 'runs' ? 'on' : ''} onClick={() => setTab('runs')}>Runs</button>
      </div>
      {tab === 'setup' && <>
      {!dark && <SgPicker sg={sg} onChange={setSg} />}

      <Field label="Example structures (CIF)">
        <div className="sgrow">
          {EXAMPLES.map((e) => (
            <button key={e.id} className={'dbtn' + (ex?.id === e.id ? ' on' : '')} onClick={() => pickExample(e.id)}>{e.name} · {e.formula}</button>
          ))}
          {ex && <button className="dbtn" onClick={() => setExId(null)}>Default cell</button>}
        </div>
        <More label={ex ? `About ${ex.name}` : 'About the default cell'}>
        {ex ? (
          <p>
            <b>{ex.name}</b> ({ex.formula}), {ex.hm}, No. {ex.sgNumber}. Cell a={ex.cell.a} b={ex.cell.b} c={ex.cell.c} Å, α={ex.cell.alpha}° β={ex.cell.beta}° γ={ex.cell.gamma}°. {ex.atoms.length} atoms in the asymmetric unit: {ex.atoms.map((a) => `${a.label} (${a.x}, ${a.y}, ${a.z})`).join(', ')}. Source: {ex.source}.
          </p>
        ) : (
          <p>Without an example the page uses a small schematic cell for the lattice system, so the picture stays readable: {m.cellLabel}. Load an example to see a real cell.</p>
        )}
        </More>
      </Field>

      <Field label="Experiment">
        <Seg<string> value={String(lambda)} onChange={(v) => setLambda(Number(v))} options={[['1.5418', 'Cu Kα 1.54 Å'], ['0.7107', 'Mo Kα 0.71 Å']]} />
        <div className="slider-row">
          <span title="resolution d_min">d<sub>min</sub></span>
          <input type="range" min={0.3} max={1.5} step={0.05} value={dmin} onChange={(e) => setDmin(Number(e.target.value))} />
          <b className="mono">{dmin.toFixed(2)} Å</b>
        </div>
        {beyond && <div className="warn">d<sub>min</sub> &lt; λ/2: at most {pct(reach[grp])} of the data can be measured. Use Mo Kα or raise d<sub>min</sub>.
          <More label="Why"><p>Below λ/2 = {(lambda / 2).toFixed(2)} Å the resolution sphere pokes out of the limiting sphere; the grey points in that outer shell can never reach the Ewald sphere with this wavelength.</p></More></div>}
        <div className="sgrow">
          <button className="dbtn wide" onClick={() => setSeed((s) => s + 1)}>New crystal orientation</button>
        </div>
        <Check label="Show missing reflections" checked={showMissing} onChange={setShowMissing} color={COL.absent} />
        <Check label="Show Ewald sphere" checked={showEwald} onChange={setShowEwald} />
      </Field>


      </>}
      {tab === 'runs' && <>
      {!dark && <div className="quick">
        <span className="q-k">{sg.number}. {obs(sg.hmPretty)}</span>
        <span className="q-k">{lambda > 1 ? 'Cu Kα' : 'Mo Kα'}</span>
        <span className="q-k">d<sub>min</sub> {dmin.toFixed(2)} Å</span>
        <button className="q-edit" onClick={() => setTab('setup')}>change</button>
      </div>}
      <Field label="Runs">
        {([['Single axis', ['omega', 'phi']], ['Coverage of the sphere', ['quarter', 'half', 'full']]] as [string, string[]][]).map(([title, keys]) => (
          <div key={title} className="preset-row">
            <span className="fine">{title}</span>
            <div className="presets">
              {keys.map((k) => (
                <button key={k} className={'pbtn' + (preset === k ? ' on' : '')} title={PRESETS[k].note} onClick={() => { setRuns(withIds(PRESETS[k].runs)); setSel(0); setPreset(k); setT(0); setPlaying(true); }}>{PRESETS[k].label}</button>
              ))}
            </div>
          </div>
        ))}
        <More label="About these runs">
        {preset ? <p>{PRESETS[preset].label}: {PRESETS[preset].note}, detector at 2θ = {pDet}°, so the panel covers roughly {Math.max(0, pDet - 45)}° to {pDet + 45}° (it follows 2θ<sub>max</sub>, so Mo or a coarse d<sub>min</sub> moves it lower); the dashed ring in the detector frame is 2θ<sub>max</sub>. P completeness counts hkl and h̄k̄l̄ as separate reflections; Bijvoet-pair completeness (both mates measured) can be lower. The completeness bars above show what this gives for the current space group, λ and d<sub>min</sub>.</p>
          : <p>The page opens with one ω run and the detector arm at 2θ = 75°. Change det 2θ in a run to swing the detector; the detector frame on the right shows where the spots land.</p>}
        </More>
        {runs.map((r, i) => (
          <div key={r.id} className={`runcard ${i === sel ? 'on' : ''}`} onClick={() => setSel(i)}>
            <div className="run-head">
              <b>Run {i + 1}</b>
              <Seg<'omega' | 'phi'> value={r.axis} onChange={(v) => upd(i, { axis: v, ...(v === 'phi' ? { start: 0, end: 360 } : { start: -60, end: 60 }) })}
                options={[['omega', 'ω scan'], ['phi', 'φ scan']]} />
              <span className="muted">{perRun[i] ? perRun[i].reduce((s, v) => s + v, 0) : 0} refl.</span>
              <button className="dbtn x" disabled={runs.length <= 1} title={runs.length <= 1 ? 'At least one run is needed' : 'Remove run'} onClick={(e) => { if (runs.length <= 1) return; e.stopPropagation(); setPreset(null); setRuns((rs) => rs.filter((_, k) => k !== i)); setSel(0); }} aria-label="Remove run">×</button>
            </div>
            <div className="run-grid">
              <Num label={`${r.axis === 'phi' ? 'φ' : 'ω'} start`} v={r.start} min={-180} max={360} onChange={(v) => upd(i, { start: Math.max(Math.min(v, r.end), r.end - 360) })} />
              <Num label={`${r.axis === 'phi' ? 'φ' : 'ω'} end`} v={r.end} min={-180} max={360} onChange={(v) => upd(i, { end: Math.max(v, r.start), ...(v - r.start > 360 ? { end: r.start + 360 } : {}) })} />
              <Num label="χ" v={r.chi} min={-90} max={90} onChange={(v) => upd(i, { chi: v })} />
              {r.axis === 'omega'
                ? <Num label="φ" v={r.phi} min={-180} max={360} onChange={(v) => upd(i, { phi: v })} />
                : <Num label="ω" v={r.omega} min={-180} max={180} onChange={(v) => upd(i, { omega: v })} />}
              <Num label="det 2θ" v={r.det2t} min={-120} max={120} onChange={(v) => upd(i, { det2t: v })} />
            </div>
          </div>
        ))}
        <button className="dbtn wide" onClick={() => { setPreset(null); setRuns((rs) => [...rs, { id: nextId++, axis: 'omega', start: -60, end: 60, omega: 0, chi: 30, phi: 45 * rs.length, det2t: 75 }]); setSel(runs.length); }}>+ Add run</button>
      </Field>

      </>}
      <More label="Model limits"><p>Simplified kappa-free goniometer (ω, χ, φ) and a flat detector of ±{DET_HALF_W}° × ±{DET_HALF_H}°. Real instrument limits (collisions, beam stop, kappa geometry) are not modelled.</p></More>
    </SimShell>
  );
}

function Num({ label: lab, v, min, max, onChange }: { label: string; v: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="num" onClick={(e) => e.stopPropagation()}>
      <span>{lab}</span>
      <input type="number" value={v} min={min} max={max} step={5} onChange={(e) => onChange(Math.max(min, Math.min(max, Number(e.target.value))))} />
    </label>
  );
}
