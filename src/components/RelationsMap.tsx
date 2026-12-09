import React from 'react';
import { obSvg } from '../lib/ob.tsx';
import type { GroupModel } from '../lib/model.ts';

export type NodeId = 'lattice' | 'basis' | 'H' | 'G' | 'P' | 'L' | 'pos' | 'abs' | 'ano' | 'int';

interface Props {
  m: GroupModel;
  selected: NodeId;
  onSelect: (n: NodeId) => void;
}

const W = 1160;
const HH = 600;
const COL_L = { x: 24, w: 200 };
const COL_M = { x: 410, w: 330 };
const COL_R = { x: 880, w: 256 };
const ROW = [118, 258, 398, 538];
const NODE_H = 96;

function Node({
  id, x, y, w, h, color, soft, title, badge, value, sub, selected, onSelect,
}: {
  id: NodeId; x: number; y: number; w: number; h: number; color: string; soft: string;
  title: string; badge?: string; value?: string; sub: string; selected: boolean; onSelect: (n: NodeId) => void;
}) {
  return (
    <g style={{ cursor: 'pointer' }} onClick={() => onSelect(id)} role="button" aria-label={title}>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={soft} stroke={color} strokeWidth={selected ? 2.4 : 1.2} />
      <rect x={x} y={y + 10} width={4} height={h - 20} rx={2} fill={color} />
      <text x={x + 18} y={y + 26} fontSize={14} fontWeight={600} fill="var(--ink)">{title}</text>
      {badge && (
        <text x={x + w - 16} y={y + 26} fontSize={13} fontWeight={700} textAnchor="end" fill={color} className="mono">{badge}</text>
      )}
      {value && (
        <text x={x + 18} y={y + 54} fontSize={19} fontWeight={600} fill={color} className="mono">{obSvg(value)}</text>
      )}
      <text x={x + 18} y={y + (value ? 78 : 52)} fontSize={12} fill="var(--ink-2)">{sub}</text>
    </g>
  );
}

function OutBox({
  id, y, color, title, sub, icon, selected, onSelect,
}: {
  id: NodeId; y: number; color: string; title: string; sub: string; icon: React.ReactNode; selected: boolean; onSelect: (n: NodeId) => void;
}) {
  const x = COL_R.x;
  const w = COL_R.w;
  return (
    <g style={{ cursor: 'pointer' }} onClick={() => onSelect(id)}>
      <rect x={x} y={y} width={w} height={NODE_H} rx={10} fill="var(--surface)" stroke={selected ? color : 'var(--line-strong)'} strokeWidth={selected ? 2.2 : 1} />
      <g transform={`translate(${x + 14}, ${y + 18})`}>{icon}</g>
      <text x={x + 86} y={y + 34} fontSize={13.5} fontWeight={600} fill="var(--ink)">{title}</text>
      {sub.split('\n').map((line, i) => (
        <text key={i} x={x + 86} y={y + 54 + i * 16} fontSize={11.5} fill="var(--ink-2)">{obSvg(line)}</text>
      ))}
    </g>
  );
}

/* tiny pattern icons, 64 x 60 */
function GridIcon({ color, mode }: { color: string; mode: 'pos' | 'abs' | 'int' | 'ano' }) {
  const pts: React.ReactNode[] = [];
  const sizes = [
    [2.2, 4.2, 1.6, 4.2, 2.2],
    [3.6, 1.4, 5.0, 1.4, 3.6],
    [1.8, 5.0, 0, 5.0, 1.8],
    [3.6, 1.4, 5.0, 1.4, 3.6],
    [2.2, 4.2, 1.6, 4.2, 2.2],
  ];
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 5; j++) {
      const cx = 6 + j * 13;
      const cy = 4 + i * 13;
      if (i === 2 && j === 2) {
        pts.push(<circle key={`${i}${j}`} cx={cx} cy={cy} r={1.2} fill="var(--muted)" />);
        continue;
      }
      if (mode === 'pos') {
        pts.push(<circle key={`${i}${j}`} cx={cx} cy={cy} r={2.6} fill={color} />);
      } else if (mode === 'abs') {
        const absent = i === 2 && j % 2 === 1;
        pts.push(
          absent ? (
            <g key={`${i}${j}`} stroke={color} strokeWidth={1.4}>
              <line x1={cx - 3} y1={cy - 3} x2={cx + 3} y2={cy + 3} />
              <line x1={cx - 3} y1={cy + 3} x2={cx + 3} y2={cy - 3} />
            </g>
          ) : (
            <circle key={`${i}${j}`} cx={cx} cy={cy} r={2.4} fill="var(--line-strong)" />
          )
        );
      } else {
        let r = sizes[i][j];
        if (mode === 'ano') r = r * (i < 2 || (i === 2 && j < 2) ? 1.18 : 0.78);
        pts.push(<circle key={`${i}${j}`} cx={cx} cy={cy} r={r} fill={color} />);
      }
    }
  }
  return <g>{pts}</g>;
}

function Arrow({ d, color, dashed, label, lx, ly, anchor = 'start' }: {
  d: string; color: string; dashed?: boolean; label?: string; lx?: number; ly?: number; anchor?: 'start' | 'middle' | 'end';
}) {
  const id = `ah-${color.replace(/[^a-z]/gi, '')}`;
  return (
    <g>
      <path d={d} fill="none" stroke={color} strokeWidth={1.6} strokeDasharray={dashed ? '5 4' : undefined} markerEnd={`url(#${id})`} />
      {label && (
        <text x={lx} y={ly} fontSize={11.5} fill={color} textAnchor={anchor} fontWeight={500}>
          {label.split('\n').map((t, i) => (
            <tspan key={i} x={lx} dy={i === 0 ? 0 : 14}>{t}</tspan>
          ))}
        </text>
      )}
    </g>
  );
}

export function RelationsMap({ m, selected, onSelect }: Props) {
  const nodeY = (r: number) => ROW[r] - NODE_H / 2;
  const mx = COL_M.x;
  const mw = COL_M.w;
  const cx = mx + mw / 2;
  const colors = ['lat', 'sg', 'pt', 'laue'];

  const latY = 66;
  const latH = 150;
  const basY = 286;
  const basH = 150;

  return (
    <svg viewBox={`0 0 ${W} ${HH}`} width="100%" style={{ display: 'block' }} role="img" aria-label="How lattice group, space group, point group and Laue group relate">
      <defs>
        {colors.map((c) => (
          <marker key={c} id={`ah-var${c}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" fill={`var(--${c})`} />
          </marker>
        ))}
        <marker id="ah-varink2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="var(--ink-2)" />
        </marker>
      </defs>

      {/* column headings */}
      <text x={COL_L.x} y={30} fontSize={11} fontWeight={700} letterSpacing="0.08em" fill="var(--muted)">REAL SPACE · THE CRYSTAL</text>
      <text x={mx} y={30} fontSize={11} fontWeight={700} letterSpacing="0.08em" fill="var(--muted)">SYMMETRY GROUPS</text>
      <text x={COL_R.x} y={30} fontSize={11} fontWeight={700} letterSpacing="0.08em" fill="var(--muted)">IN THE DIFFRACTION PATTERN</text>
      <line x1={COL_L.x} y1={40} x2={W - 24} y2={40} stroke="var(--line)" />

      {/* ---------- left: lattice + basis ---------- */}
      <g style={{ cursor: 'pointer' }} onClick={() => onSelect('lattice')}>
        <rect x={COL_L.x} y={latY} width={COL_L.w} height={latH} rx={10} fill="var(--surface)" stroke={selected === 'lattice' ? 'var(--lat)' : 'var(--line-strong)'} strokeWidth={selected === 'lattice' ? 2.2 : 1} />
        <text x={COL_L.x + 16} y={latY + 26} fontSize={14} fontWeight={600} fill="var(--ink)">Lattice</text>
        <text x={COL_L.x + 16} y={latY + 44} fontSize={11.5} fill="var(--ink-2)">{m.sg.bravais} · {m.bravaisName}</text>
        <g transform={`translate(${COL_L.x + 30}, ${latY + 62})`}>
          {[0, 1, 2, 3, 4, 5].map((i) =>
            [0, 1, 2].map((j) => (
              <circle key={`${i}${j}`} cx={i * 28 + j * 7} cy={j * 30} r={3} fill="var(--lat)" />
            ))
          )}
        </g>
      </g>
      <text x={COL_L.x + COL_L.w / 2} y={basY - 18} fontSize={20} textAnchor="middle" fill="var(--muted)">+</text>
      <g style={{ cursor: 'pointer' }} onClick={() => onSelect('basis')}>
        <rect x={COL_L.x} y={basY} width={COL_L.w} height={basH} rx={10} fill="var(--surface)" stroke={selected === 'basis' ? 'var(--ink)' : 'var(--line-strong)'} strokeWidth={selected === 'basis' ? 2.2 : 1} />
        <text x={COL_L.x + 16} y={basY + 26} fontSize={14} fontWeight={600} fill="var(--ink)">Basis</text>
        <text x={COL_L.x + 16} y={basY + 44} fontSize={11.5} fill="var(--ink-2)">the atoms inside one cell</text>
        <g transform={`translate(${COL_L.x + 58}, ${basY + 64})`}>
          <polygon points="0,62 46,0 84,54" fill="none" stroke="var(--line-strong)" strokeWidth={1.2} />
          <circle cx={0} cy={62} r={10} fill="var(--atomA)" />
          <circle cx={46} cy={0} r={7.5} fill="var(--atomB)" />
          <circle cx={84} cy={54} r={5.5} fill="var(--atomC)" stroke="var(--line-strong)" />
        </g>
      </g>
      <text x={COL_L.x} y={basY + basH + 26} fontSize={12} fill="var(--ink-2)">Crystal = lattice + basis.</text>
      <text x={COL_L.x} y={basY + basH + 44} fontSize={12} fill="var(--ink-2)">The basis can only remove</text>
      <text x={COL_L.x} y={basY + basH + 60} fontSize={12} fill="var(--ink-2)">symmetry the lattice offers.</text>

      {/* ---------- middle: groups ---------- */}
      <Node id="H" x={mx} y={nodeY(0)} w={mw} h={NODE_H} color="var(--lat)" soft="var(--lat-soft)"
        title="Lattice group" badge="H" value={`${m.holoPretty}  ·  order ${m.H.length}`}
        sub="point group of the empty lattice (holohedry)" selected={selected === 'H'} onSelect={onSelect} />
      <Node id="G" x={mx} y={nodeY(1)} w={mw} h={NODE_H} color="var(--sg)" soft="var(--sg-soft)"
        title="Space group" badge="G" value={`${m.sg.hmPretty}  ·  No. ${m.sg.number}`}
        sub="translations + rotations, mirrors, screws, glides" selected={selected === 'G'} onSelect={onSelect} />
      <Node id="P" x={mx} y={nodeY(2)} w={mw} h={NODE_H} color="var(--pt)" soft="var(--pt-soft)"
        title="Point group" badge="P" value={`${m.pgPretty}  ·  order ${m.P.length}`}
        sub="directions only: screw → rotation, glide → mirror" selected={selected === 'P'} onSelect={onSelect} />
      <Node id="L" x={mx} y={nodeY(3)} w={mw} h={NODE_H} color="var(--laue)" soft="var(--laue-soft)"
        title="Laue group" badge="L" value={`${m.lauePretty}  ·  order ${m.L.length}`}
        sub="point group + inversion centre" selected={selected === 'L'} onSelect={onSelect} />

      {/* real space -> groups */}
      <Arrow d={`M ${COL_L.x + COL_L.w} ${latY + 40} C ${COL_L.x + COL_L.w + 90} ${latY + 40}, ${mx - 90} ${ROW[0]}, ${mx - 2} ${ROW[0]}`} color="var(--lat)"
        label="symmetry of the grid alone" lx={COL_L.x + COL_L.w + 26} ly={latY + 18} />
      <Arrow d={`M ${COL_L.x + COL_L.w} ${latY + latH - 30} C ${COL_L.x + COL_L.w + 90} ${latY + latH - 30}, ${mx - 90} ${ROW[1] - 16}, ${mx - 2} ${ROW[1] - 16}`} color="var(--sg)" />
      <Arrow d={`M ${COL_L.x + COL_L.w} ${basY + 50} C ${COL_L.x + COL_L.w + 90} ${basY + 50}, ${mx - 90} ${ROW[1] + 16}, ${mx - 2} ${ROW[1] + 16}`} color="var(--sg)"
        label={'lattice + basis\ntogether'} lx={COL_L.x + COL_L.w + 70} ly={basY + 86} />

      {/* G -> P -> L */}
      <Arrow d={`M ${cx} ${ROW[1] + NODE_H / 2} L ${cx} ${ROW[2] - NODE_H / 2 - 2}`} color="var(--pt)"
        label="drop the translations (G / T)" lx={cx + 12} ly={ROW[1] + NODE_H / 2 + 26} />
      <Arrow d={`M ${cx} ${ROW[2] + NODE_H / 2} L ${cx} ${ROW[3] - NODE_H / 2 - 2}`} color="var(--laue)"
        label="add 1̄ (Friedel's law)" lx={cx + 12} ly={ROW[2] + NODE_H / 2 + 26} />

      {/* groups -> diffraction */}
      <Arrow d={`M ${mx + mw} ${ROW[0]} L ${COL_R.x - 2} ${ROW[0]}`} color="var(--lat)" label="geometry" lx={(mx + mw + COL_R.x) / 2} ly={ROW[0] - 8} anchor="middle" />
      <Arrow d={`M ${mx + mw} ${ROW[1]} L ${COL_R.x - 2} ${ROW[1]}`} color="var(--sg)" label="F(hkl) = 0" lx={(mx + mw + COL_R.x) / 2} ly={ROW[1] - 8} anchor="middle" />
      <Arrow d={`M ${mx + mw} ${ROW[2]} L ${COL_R.x - 2} ${ROW[2]}`} color="var(--pt)" dashed label="with anomalous" lx={(mx + mw + COL_R.x) / 2} ly={ROW[2] - 8} anchor="middle" />
      <Arrow d={`M ${mx + mw} ${ROW[3]} L ${COL_R.x - 2} ${ROW[3]}`} color="var(--laue)" label="normal case" lx={(mx + mw + COL_R.x) / 2} ly={ROW[3] - 8} anchor="middle" />

      {/* ---------- right: what you see ---------- */}
      <OutBox id="pos" y={nodeY(0)} color="var(--lat)" title="Spot positions" sub={'the reciprocal lattice;\nsymmetry H'}
        icon={<GridIcon color="var(--lat)" mode="pos" />} selected={selected === 'pos'} onSelect={onSelect} />
      <OutBox id="abs" y={nodeY(1)} color="var(--sg)" title="Systematic absences" sub={'centring, screw axes,\nglide planes'}
        icon={<GridIcon color="var(--sg)" mode="abs" />} selected={selected === 'abs'} onSelect={onSelect} />
      <OutBox id="ano" y={nodeY(2)} color="var(--pt)" title="Anomalous intensities" sub={'I(hkl) ≠ I(h̄k̄l̄);\nsymmetry P'}
        icon={<GridIcon color="var(--pt)" mode="ano" />} selected={selected === 'ano'} onSelect={onSelect} />
      <OutBox id="int" y={nodeY(3)} color="var(--laue)" title="Intensities" sub={'I(hkl) = I(h̄k̄l̄);\nsymmetry L'}
        icon={<GridIcon color="var(--laue)" mode="int" />} selected={selected === 'int'} onSelect={onSelect} />

    </svg>
  );
}
