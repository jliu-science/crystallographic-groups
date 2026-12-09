import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js';

export interface SceneCtx {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls;
  root: THREE.Group;
  dom: HTMLDivElement;
  onFrame: Set<(t: number) => void>;
}

/** Creates a three.js scene inside the returned ref'd div. Rebuild content via `root`. */
export function useScene(cameraDistance = 4) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [ctx, setCtx] = useState<SceneCtx | null>(null);

  useEffect(() => {
    const dom = mountRef.current;
    if (!dom) return;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 200);
    camera.position.set(cameraDistance * 0.75, -cameraDistance * 0.9, cameraDistance * 0.65);
    camera.up.set(0, 0, 1);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    dom.appendChild(renderer.domElement);
    const labels = new CSS2DRenderer();
    labels.domElement.style.position = 'absolute';
    labels.domElement.style.inset = '0';
    labels.domElement.style.pointerEvents = 'none';
    dom.appendChild(labels.domElement);

    // Ctrl/⌘ + wheel is the browser's page zoom: keep it away from OrbitControls (which would preventDefault it)
    const passZoom = (e: WheelEvent) => { if (e.ctrlKey || e.metaKey) e.stopImmediatePropagation(); };
    renderer.domElement.addEventListener('wheel', passZoom, { capture: true });
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    // alive on arrival: a slow drift (~2°/s) until the visitor grabs the view, then it is theirs (joe 2026-12-07)
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.35;
    const cv = renderer.domElement;
    cv.style.cursor = 'grab';
    const hint = document.createElement('div');
    hint.className = 'orbit-hint';
    hint.textContent = 'Drag to orbit';
    let seen = false;
    try { seen = localStorage.getItem('orbitHint') === '1'; } catch { /* private mode */ }
    if (!seen) dom.appendChild(hint);
    const onStart = () => {
      controls.autoRotate = false;
      cv.style.cursor = 'grabbing';
      if (hint.isConnected) {
        try { localStorage.setItem('orbitHint', '1'); } catch { /* ignore */ }
        hint.classList.add('gone');
        setTimeout(() => hint.remove(), 450);
      }
    };
    const onEnd = () => { cv.style.cursor = 'grab'; };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);

    scene.add(new THREE.AmbientLight(0xffffff, 0.65));
    const dl = new THREE.DirectionalLight(0xffffff, 1.1);
    dl.position.set(3, -4, 5);
    scene.add(dl);
    const root = new THREE.Group();
    scene.add(root);

    const onFrame = new Set<(t: number) => void>();
    const resize = () => {
      const w = dom.clientWidth;
      const h = dom.clientHeight;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h);
      labels.setSize(w, h);
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(dom);
    window.addEventListener('resize', resize);
    resize();
    let raf = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      onFrame.forEach((f) => f(t));
      controls.update();
      renderer.render(scene, camera);
      labels.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);
    setCtx({ scene, camera, renderer, controls, root, dom, onFrame });
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('resize', resize);
      renderer.domElement.removeEventListener('wheel', passZoom, { capture: true });
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      hint.remove();
      controls.dispose();
      renderer.dispose();
      dom.innerHTML = '';
    };
  }, [cameraDistance]);

  return { mountRef, ctx };
}

export function clearGroup(g: THREE.Object3D) {
  for (const child of [...g.children]) {
    g.remove(child);
    child.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const mat = (mesh as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
      if (o instanceof CSS2DObject) o.element.remove();
    });
  }
}

export function label(text: string, cls = 'lbl'): CSS2DObject {
  const el = document.createElement('div');
  el.className = cls;
  el.textContent = text;
  return new CSS2DObject(el);
}

export function line(points: THREE.Vector3[], color: string | number, opacity = 1, dashed = false): THREE.Line {
  const geom = new THREE.BufferGeometry().setFromPoints(points);
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color, transparent: opacity < 1, opacity, dashSize: 0.05, gapSize: 0.035 })
    : new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });
  const l = new THREE.Line(geom, mat);
  if (dashed) l.computeLineDistances();
  return l;
}

export const COL = {
  H: '#1f5fae',      // lattice group H (home #7fb2ff)
  L: '#13805e',      // Laue group L (home #4fdcaa)
  P: '#7a3fb0',      // point group P (home #c99bff)
  G: '#c23a22',      // space group G (home #ff7a55)
  beam: '#c27a00',
  grid: '#c9ced6',
  text: '#14171c',
  absent: '#7d8591', // slate grey
  dim: '#9aa1ab',
};
