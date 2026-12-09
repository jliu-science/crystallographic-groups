import React, { useEffect, useRef, useState } from 'react';

/**
 * "Optical magnet" for 2D diffraction photos (jie 2026-12-07): the cursor becomes a crosshair, the spot nearest the
 * pointer gets a thin glowing ring and its indices before any click, and the focus spot plays one quiet ripple
 * shortly after the page opens. Drawn inside the photo's own <svg>, so it works in any viewBox units.
 */
export interface MagnetPt { x: number; y: number; label: React.ReactNode }

export function Magnet({ pts, r, fs, sw, color = '#ffffff', ripple }: {
  pts: MagnetPt[]; r: number; fs: number; sw: number; color?: string; ripple?: { x: number; y: number } | null;
}) {
  const gRef = useRef<SVGGElement>(null);
  const ptsRef = useRef(pts);
  ptsRef.current = pts;
  const [hov, setHov] = useState(-1);
  useEffect(() => {
    const svg = gRef.current?.ownerSVGElement;
    if (!svg) return;
    const prev = svg.style.cursor;
    svg.style.cursor = 'crosshair';
    const move = (e: PointerEvent) => {
      const m = svg.getScreenCTM();
      if (!m) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      let bi = -1, bd = Infinity;
      ptsRef.current.forEach((q, i) => { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < bd) { bd = d; bi = i; } });
      setHov(bd < (r * 2.6) ** 2 ? bi : -1);
    };
    const leave = () => setHov(-1);
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerleave', leave);
    return () => { svg.removeEventListener('pointermove', move); svg.removeEventListener('pointerleave', leave); svg.style.cursor = prev; };
  }, [r]);
  const q = hov >= 0 ? pts[hov] : null;
  return (
    <g ref={gRef} pointerEvents="none" className="mg">
      {ripple && (
        <>
          <circle className="mg-ripple" cx={ripple.x} cy={ripple.y} r={r} fill="none" stroke={color} strokeWidth={sw} />
          <circle className="mg-ripple mg-ripple2" cx={ripple.x} cy={ripple.y} r={r} fill="none" stroke={color} strokeWidth={sw} />
        </>
      )}
      {q && (
        <g className="mg-hit">
          <circle cx={q.x} cy={q.y} r={r * 1.35} fill="none" stroke={color} strokeOpacity={0.18} strokeWidth={sw * 4} />
          <circle cx={q.x} cy={q.y} r={r} fill="none" stroke={color} strokeOpacity={0.85} strokeWidth={sw} />
          <text x={q.x + r * 1.15} y={q.y - r * 1.05} fontSize={fs} fill={color} fillOpacity={0.9} paintOrder="stroke" stroke="#050608" strokeWidth={fs * 0.22}>{q.label}</text>
        </g>
      )}
    </g>
  );
}
