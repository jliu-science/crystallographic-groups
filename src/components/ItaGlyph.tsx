/**
 * Independently drawn procedural SVG symbols for the 26 nontrivial 3D
 * crystallographic symmetry elements, following standard crystallographic
 * notation (as codified in International Tables for Crystallography, Vol. A,
 * Table 1.4.2.1), plus an original tiling diagram illustrating the
 * crystallographic restriction theorem. No third-party figures or tables are
 * reproduced.
 */
import React from 'react';

const P_COL = '#b399d4';
const G_COL = '#dc7b62';

/** Regular polygon vertices around (cx, cy) with radius r and starting angle deg0. */
function polyPts(n: number, r: number, deg0 = -90, cx = 16, cy = 16): [number, number][] {
  return Array.from({ length: n }, (_, i) => {
    const a = ((deg0 + (360 * i) / n) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
}

function ptsStr(pts: [number, number][]) {
  return pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
}

/**
 * Screw-axis barbs as in ITA Vol. A: straight strokes that continue a polygon edge beyond a vertex.
 * hand +1 (n₁, n₂ for 6) and hand −1 (n₃ for 4, n₂ for 3, n₄/n₅ for 6) give mirror-image pinwheels.
 * Number of barbs = n / gcd(n, p): 4₁ 4₃ 6₁ 6₅ have n, 6₂ 6₄ have 3, 4₂ 6₃ have 2 (opposite vertices).
 */
function screwTails(n: number, r: number, len: number, hand: 1 | -1, deg0: number, count = n): React.ReactNode {
  const step = n / count;
  const v = (deg: number): [number, number] => [16 + r * Math.cos((deg * Math.PI) / 180), 16 + r * Math.sin((deg * Math.PI) / 180)];
  return Array.from({ length: count }, (_, k) => {
    const deg = deg0 + (360 * k * step) / n;
    const [x0, y0] = v(deg);
    const [xn, yn] = v(deg + (hand * 360) / n);
    const dx = x0 - xn, dy = y0 - yn, l = Math.hypot(dx, dy);
    const x1 = x0 + (dx / l) * len, y1 = y0 + (dy / l) * len;
    return <line key={k} x1={x0.toFixed(2)} y1={y0.toFixed(2)} x2={x1.toFixed(2)} y2={y1.toFixed(2)} strokeWidth="1.9" strokeLinecap="round" />;
  });
}

export function ItaGlyph({
  id,
  size = 28,
  color,
  hollowFill = '#14171c',
}: {
  id: string;
  size?: number;
  color?: string;
  hollowFill?: string;
}) {
  const isG = ['a', 'b', 'c', 'n', 'd', 'e', '2_1', '3_1', '3_2', '4_1', '4_2', '4_3', '6_1', '6_2', '6_3', '6_4', '6_5'].includes(id);
  const c = color ?? (isG ? G_COL : P_COL);

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="ita-glyph" style={{ stroke: c, fill: c }}>
      {/* Inversion centre 1̄: small open circle */}
      {id === 'inv' && (
        <circle cx="16" cy="16" r="5.2" fill={hollowFill} strokeWidth="2.4" />
      )}

      {/* Mirror plane m: thick solid line */}
      {id === 'm' && (
        <line x1="4" y1="16" x2="28" y2="16" strokeWidth="3.2" strokeLinecap="round" />
      )}

      {/* a-glide: dashed line (glide in projection plane, along a) */}
      {id === 'a' && (
        <line x1="4" y1="16" x2="28" y2="16" strokeWidth="2.6" strokeDasharray="5.5 3.5" strokeLinecap="round" />
      )}

      {/* b-glide: vertical dashed line (glide along b) */}
      {id === 'b' && (
        <line x1="16" y1="4" x2="16" y2="28" strokeWidth="2.6" strokeDasharray="5.5 3.5" strokeLinecap="round" />
      )}

      {/* c-glide: dotted line (glide normal to projection plane) */}
      {id === 'c' && (
        <line x1="4.5" y1="16" x2="27.5" y2="16" strokeWidth="3" strokeDasharray="0.1 5.2" strokeLinecap="round" />
      )}

      {/* n-glide: dash-dot line */}
      {id === 'n' && (
        <>
          <line x1="3.5" y1="16" x2="11" y2="16" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="16" cy="16" r="1.5" stroke="none" />
          <line x1="21" y1="16" x2="28.5" y2="16" strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}

      {/* d-glide: dash-dot with directional arrowhead (ITA diamond glide) */}
      {id === 'd' && (
        <>
          <line x1="3.5" y1="16" x2="11" y2="16" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="15.2" cy="16" r="1.4" stroke="none" />
          <line x1="19.5" y1="16" x2="25.5" y2="16" strokeWidth="2.4" strokeLinecap="round" />
          <polygon points="29,16 23.8,13 23.8,19" stroke="none" />
        </>
      )}

      {/* e-glide normal to the projection plane: dash-dot-dot line (ITA Vol. A, de Wolff et al. 1992) */}
      {id === 'e' && (
        <line x1="3.5" y1="16" x2="28.5" y2="16" strokeWidth="2.6" strokeDasharray="5 3 0.1 3 0.1 3" strokeLinecap="round" />
      )}

      {/* 2-fold rotation: filled lens (digon) */}
      {id === '2' && (
        <path d="M16,5 C21.5,11 21.5,21 16,27 C10.5,21 10.5,11 16,5 Z" stroke="none" />
      )}

      {/* 2_1 screw: filled lens with opposite curved arms */}
      {id === '2_1' && (
        <>
          <path d="M16,8 C20,12.5 20,19.5 16,24 C12,19.5 12,12.5 16,8 Z" stroke="none" />
          <path d="M16,8.2 Q19.5,4.2 24,5.5" fill="none" strokeWidth="2" strokeLinecap="round" />
          <path d="M16,23.8 Q12.5,27.8 8,26.5" fill="none" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {/* 3-fold rotation: filled equilateral triangle */}
      {id === '3' && (
        <polygon points={ptsStr(polyPts(3, 10.2, -90))} stroke="none" />
      )}

      {/* 3_1 / 3_2 screw axes */}
      {id === '3_1' && (
        <>
          <polygon points={ptsStr(polyPts(3, 7.6, -90))} stroke="none" />
          {screwTails(3, 7.6, 6.2, 1, -90)}
        </>
      )}
      {id === '3_2' && (
        <>
          <polygon points={ptsStr(polyPts(3, 7.6, -90))} stroke="none" />
          {screwTails(3, 7.6, 6.2, -1, -90)}
        </>
      )}

      {/* 3̄ rotoinversion: triangle with open circle (3 + 1̄) */}
      {id === '3bar' && (
        <>
          <polygon points={ptsStr(polyPts(3, 10.6, -90))} stroke="none" />
          <circle cx="16" cy="16.4" r="3.4" fill={hollowFill} strokeWidth="1.6" />
        </>
      )}

      {/* 4-fold rotation: filled square */}
      {id === '4' && (
        <rect x="8.5" y="8.5" width="15" height="15" stroke="none" />
      )}

      {/* 4_1 / 4_2 / 4_3 screw axes */}
      {id === '4_1' && (
        <>
          <polygon points={ptsStr(polyPts(4, 7.8, -45))} stroke="none" />
          {screwTails(4, 7.8, 6.0, 1, -45)}
        </>
      )}
      {id === '4_2' && (
        <>
          <polygon points={ptsStr(polyPts(4, 7.8, -45))} stroke="none" />
          {screwTails(4, 7.8, 6.0, -1, -45, 2)}
        </>
      )}
      {id === '4_3' && (
        <>
          <polygon points={ptsStr(polyPts(4, 7.8, -45))} stroke="none" />
          {screwTails(4, 7.8, 6.0, -1, -45)}
        </>
      )}

      {/* 4̄ rotoinversion: open square with inner filled lens (4̄² = 2) */}
      {id === '4bar' && (
        <>
          <rect x="7.5" y="7.5" width="17" height="17" fill={hollowFill} strokeWidth="2.3" />
          <path d="M16,10.2 C19.4,13.5 19.4,18.5 16,21.8 C12.6,18.5 12.6,13.5 16,10.2 Z" stroke="none" />
        </>
      )}

      {/* 6-fold rotation: filled regular hexagon */}
      {id === '6' && (
        <polygon points={ptsStr(polyPts(6, 10, 0))} stroke="none" />
      )}

      {/* 6_1 .. 6_5 screw axes */}
      {id === '6_1' && (
        <>
          <polygon points={ptsStr(polyPts(6, 7.4, 0))} stroke="none" />
          {screwTails(6, 7.4, 5.4, 1, 0)}
        </>
      )}
      {id === '6_2' && (
        <>
          <polygon points={ptsStr(polyPts(6, 7.4, 0))} stroke="none" />
          {screwTails(6, 7.4, 5.4, 1, 0, 3)}
        </>
      )}
      {id === '6_3' && (
        <>
          <polygon points={ptsStr(polyPts(6, 7.4, 0))} stroke="none" />
          {screwTails(6, 7.4, 5.4, 1, 0, 2)}
        </>
      )}
      {id === '6_4' && (
        <>
          <polygon points={ptsStr(polyPts(6, 7.4, 0))} stroke="none" />
          {screwTails(6, 7.4, 5.4, -1, 0, 3)}
        </>
      )}
      {id === '6_5' && (
        <>
          <polygon points={ptsStr(polyPts(6, 7.4, 0))} stroke="none" />
          {screwTails(6, 7.4, 5.4, -1, 0)}
        </>
      )}

      {/* 6̄ rotoinversion: open hexagon with inner filled triangle (6̄ = 3/m) */}
      {id === '6bar' && (
        <>
          <polygon points={ptsStr(polyPts(6, 10.6, 0))} fill={hollowFill} strokeWidth="2.2" />
          <polygon points={ptsStr(polyPts(3, 5.4, -90))} stroke="none" />
        </>
      )}
    </svg>
  );
}

/** Mini editorial diagram explaining why only 1, 2, 3, 4 and 6-fold axes can tile a periodic crystal lattice. */
export function RestrictionDiagram() {
  const pent = (cx: number, cy: number, r: number, rotDeg: number) =>
    ptsStr(polyPts(5, r, rotDeg, cx, cy));
  const sq = (x: number, y: number, s: number) => `${x},${y} ${x + s},${y} ${x + s},${y + s} ${x},${y + s}`;
  return (
    <svg viewBox="0 0 340 108" className="elx-restr-svg" aria-label="Squares tile the plane; regular pentagons leave a 36 degree gap">
      {/* Left: 4-fold squares tile cleanly */}
      <g>
        <text x="84" y="14" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--laue, #1f5e56)">4-fold · tiles cleanly</text>
        <g transform="translate(56, 23)" fill="rgba(31,94,86,.14)" stroke="var(--laue, #1f5e56)" strokeWidth="1.3">
          <polygon points={sq(0, 0, 28)} />
          <polygon points={sq(28, 0, 28)} />
          <polygon points={sq(0, 28, 28)} />
          <polygon points={sq(28, 28, 28)} />
        </g>
        <circle cx="84" cy="51" r="2.6" fill="var(--laue, #1f5e56)" />
        <text x="84" y="99" textAnchor="middle" fontSize="11.5" fill="var(--ink-2, #76787e)">4 × 90° = 360°</text>
      </g>
      <line x1="170" y1="14" x2="170" y2="96" stroke="var(--line, #e2e1dc)" strokeWidth="1" />
      {/* Right: 5-fold pentagons leave a 36° wedge */}
      <g>
        <text x="256" y="14" textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--sg, #9e3e2a)">5-fold · 36° gap</text>
        <g fill="rgba(158,62,42,.14)" stroke="var(--sg, #9e3e2a)" strokeWidth="1.3">
          <polygon points={pent(256, 73, 18, -90)} />
          <polygon points={pent(238.9, 49.5, 18, 18)} />
          <polygon points={pent(273.1, 49.5, 18, -198)} />
        </g>
        <path d="M256,55 L249.5,34.8 A21,21 0 0 1 262.5,34.8 Z" fill="rgba(158,62,42,.3)" stroke="var(--sg, #9e3e2a)" strokeWidth="1" strokeDasharray="2 2" />
        <text x="256" y="31" textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--sg, #9e3e2a)">36°</text>
        <circle cx="256" cy="55" r="2.5" fill="var(--sg, #9e3e2a)" />
        <text x="256" y="99" textAnchor="middle" fontSize="11.5" fill="var(--ink-2, #76787e)">3 × 108° = 324° ≠ 360°</text>
      </g>
    </svg>
  );
}
