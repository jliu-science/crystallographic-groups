import React, { useMemo, useState } from 'react';
import { pc } from '../lib/palette.ts';
import { ascii, ob, obs, Ob } from '../lib/ob.tsx';
import { SPACE_GROUPS_230, SPACE_GROUP_BY_NUMBER } from '../crystallography/spaceGroups230.ts';
import type { SpaceGroupEntry } from '../crystallography/types.ts';
import { EXAMPLES, groupModel } from '../lib/model.ts';
import { COPYRIGHT } from '../components/SimShell.tsx';
import { Stereogram } from '../components/Stereogram.tsx';
import { More } from '../components/More.tsx';
import { DEFS, CrysAlisNote } from './defs.tsx';
import type { NodeId } from '../components/RelationsMap.tsx';
import { BarText } from './AtlasPage.tsx';

/**
 * Background, drawn in the language of the 230-group sunburst: one crystal in the centre, its point group,
 * Laue group and lattice group as nested rings cut into one segment per operation (so the orders and the
 * indices [L:P], [H:L] are visible), and the four things the diffraction pattern shows as the outer band.
 */
const S = 1000, C = S / 2, R = 480;
const GAP = (34 * Math.PI) / 180; // label gap at 12 o'clock
const RING = { core: 0.27, P: [0.31, 0.45], L: [0.48, 0.62], H: [0.65, 0.79], out: [0.84, 0.985] } as const;

function arc(r0: number, r1: number, a0: number, a1: number) {
  const P = (r: number, a: number) => `${(C + r * Math.cos(a)).toFixed(2)},${(C + r * Math.sin(a)).toFixed(2)}`;
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${P(r0, a0)} L${P(r1, a0)} A${r1},${r1} 0 ${large} 1 ${P(r1, a1)} L${P(r0, a1)} A${r0},${r0} 0 ${large} 0 ${P(r0, a0)} Z`;
}

export function BackgroundPage({ sg, setSg, loadExample }: { sg: SpaceGroupEntry; setSg: (s: SpaceGroupEntry) => void; loadExample: (i: number) => void }) {
  const m = useMemo(() => groupModel(sg), [sg]);
  const [pick, setPick] = useState<NodeId>('L');
  const [hover, setHover] = useState<NodeId | null>(null);
  const sel = hover ?? pick;
  const ex = EXAMPLES.find((e) => e.sg === sg.number);
  const col = { H: pc('#7fb2ff'), L: pc('#4fdcaa'), P: pc('#c99bff'), G: pc('#ff7a55') };
  const groups: { k: 'H' | 'L' | 'P'; n: number; inner: number; sym: string; name: string; r: readonly [number, number] }[] = [
    { k: 'P', n: m.P.length, inner: m.P.length, sym: m.pgPretty, name: 'Point group', r: RING.P },
    { k: 'L', n: m.L.length, inner: m.P.length, sym: m.lauePretty, name: 'Laue group', r: RING.L },
    { k: 'H', n: m.H.length, inner: m.L.length, sym: m.holoPretty, name: 'Lattice group', r: RING.H },
  ];
  const outs: { id: NodeId; label: string; g: 'H' | 'L' | 'P' | 'G' }[] = [
    { id: 'pos', label: 'Spot positions', g: 'H' },
    { id: 'int', label: 'Intensities', g: 'L' },
    { id: 'ano', label: 'Anomalous intensities', g: 'P' },
    { id: 'abs', label: 'Systematic absences', g: 'G' },
  ];
  const ev = (id: NodeId) => ({ onMouseEnter: () => setHover(id), onMouseLeave: () => setHover(null), onClick: () => setPick(id), style: { cursor: 'pointer' } as React.CSSProperties });
  const step = (d: number) => setSg(SPACE_GROUP_BY_NUMBER.get(((sg.number - 1 + d + 230) % 230) + 1)!);
  const d = DEFS[sel];
  const selG = (['H', 'L', 'P'] as const).find((k) => k === sel) ?? (sel === 'pos' ? 'H' : sel === 'int' ? 'L' : sel === 'ano' ? 'P' : null);

  return (
    <div className="atx ax-sun bgx">
      <header className="ax-top">
        <a className="lx-back" href="#/">← Home</a>
        <h1>Background</h1>
        <p>Crystal = lattice + basis. Four groups follow, each seen in a different part of the pattern. Click a ring.</p>
        <div className="ax-tools">
          <div className="bgx-sg">
            <button onClick={() => step(-1)} aria-label="Previous space group">‹</button>
            <select value={sg.number} onChange={(e) => setSg(SPACE_GROUP_BY_NUMBER.get(Number(e.target.value))!)}>
              {SPACE_GROUPS_230.map((s) => <option key={s.number} value={s.number}>{s.number}. {ascii(s.hmPretty)}</option>)}
            </select>
            <button onClick={() => step(1)} aria-label="Next space group">›</button>
          </div>
          <div className="ax-filters">
            {EXAMPLES.map((e, i) => (
              <button key={e.sg} className={e.sg === sg.number ? 'on' : ''} onClick={() => loadExample(i)} title={e.tag}>
                <b className="bgx-ex">{obs(e.title)}</b><span className="tag">{e.tag}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="ax-field ax-sunf">
        <svg viewBox={`0 0 ${S} ${S}`} className="ax-sunsvg bgx-svg">
          {/* outer band: what the diffraction pattern shows */}
          {outs.map((o, i) => {
            const a0 = -Math.PI / 2 - Math.PI / 4 + (i * Math.PI) / 2 + 0.012, a1 = a0 + Math.PI / 2 - 0.024;
            const on = sel === o.id;
            const rm = ((RING.out[0] + RING.out[1]) / 2) * R, am = (a0 + a1) / 2;
            let rot = (am * 180) / Math.PI + 90;
            rot = ((rot % 360) + 360) % 360;
            if (rot > 90 && rot < 270) rot += 180;
            return (
              <g key={o.id} {...ev(o.id)}>
                <path d={arc(RING.out[0] * R, RING.out[1] * R, a0, a1)} fill={col[o.g]} fillOpacity={on ? 0.5 : 0.18} stroke={on ? col[o.g] : 'none'} strokeWidth={2} />
                <g transform={`translate(${(C + rm * Math.cos(am)).toFixed(1)} ${(C + rm * Math.sin(am)).toFixed(1)}) rotate(${rot.toFixed(1)})`} pointerEvents="none">
                  <text textAnchor="middle" dominantBaseline="central" fontSize={25} fill={on ? '#fff' : pc('#e6e9ed')} fontWeight={on ? 600 : 400}>{o.label} · {o.g}</text>
                </g>
              </g>
            );
          })}
          {/* nested rings: one segment per operation; solid = already in the inner group, pale = added */}
          {groups.map((g) => {
            const on = sel === g.k;
            const a0 = -Math.PI / 2 + GAP / 2, span = 2 * Math.PI - GAP, da = span / g.n;
            const gap = Math.min(0.012, da * 0.12);
            const rm = ((g.r[0] + g.r[1]) / 2) * R;
            return (
              <g key={g.k} {...ev(g.k)}>
                {Array.from({ length: g.n }, (_, i) => (
                  <path key={i} d={arc(g.r[0] * R, g.r[1] * R, a0 + i * da + gap, a0 + (i + 1) * da - gap)}
                    fill={col[g.k]} fillOpacity={((g.inner > 0 && i % Math.round(g.n / g.inner) === 0) || g.k === 'P' ? 0.62 : 0.2) * (on ? 1.25 : 0.9)} /> /* coset order: each segment of the inner ring sits over one solid segment here, followed by the [index − 1] segments it adds */
                ))}
                {on && <path d={arc(g.r[0] * R - 3, g.r[1] * R + 3, a0, a0 + span)} fill="none" stroke={col[g.k]} strokeWidth={2} />}
                <g transform={`translate(${C} ${(C - rm).toFixed(1)})`} pointerEvents="none">
                  <text x={-10} y={-8} textAnchor="end" dominantBaseline="central" fontSize={28} fontWeight={700} fill={col[g.k]}>{g.k}</text>
                  <text x={0} y={23} textAnchor="middle" dominantBaseline="central" fontSize={18} fill={pc('#c2cad5')}>order {g.n}</text>
                  <g transform={`translate(${(6 + 0.3 * 26 * [...g.sym.replace(/[̄̅]/g, '')].length).toFixed(1)} 0)`}><g transform="translate(0 -8)"><BarText t={g.sym} size={26} fill={pc("#eef0f3")} /></g></g>
                </g>
              </g>
            );
          })}
          {/* core: the crystal and its space group */}
          <g {...ev('G')}>
            <circle cx={C} cy={C} r={RING.core * R} fill="var(--st-vp-solid, #14171c)" stroke={sel === 'G' ? col.G : 'var(--st-vp-line, #2a2f37)'} strokeWidth={sel === 'G' ? 3 : 1.5} />
            <foreignObject x={C - 120} y={C - 110} width={240} height={220} pointerEvents="none">
              <div className="ax-core bgx-core"><span className="n">G · No. {sg.number}</span><b>{obs(sg.hmPretty)}</b><small>{m.ops.length} ops / cell</small></div>
            </foreignObject>
          </g>
        </svg>
        <div className="bgx-key">
          <span><i style={{ background: 'currentColor', opacity: 0.62 }} />one segment = one operation</span>
          <span><i style={{ background: 'currentColor', opacity: 0.2 }} />added by the next group: Friedel’s inversion, then the lattice</span>
        </div>
      </div>

      <aside className="ax-insp bgx-insp">
        <ol className="ax-chain">
          {([['H', 'lat', 'Lattice group', m.holoPretty, m.H.length], ['L', 'laue', 'Laue group', m.lauePretty, m.L.length], ['P', 'pt', 'Point group', m.pgPretty, m.P.length], ['G', 'sg', 'Space group', sg.hmPretty, m.ops.length]] as const).map(([k, cls, name, sym, n]) => (
            <li key={k} className={`g-${cls} ${sel === k ? 'on' : ''}`} {...ev(k as NodeId)}>
              <span className="lx-k">{k}</span>
              <b>{obs(sym)}</b>
              <small>{name}<br />order {n}</small>
            </li>
          ))}
        </ol>
        <p className="bgx-crys">Crystal = <button onClick={() => setPick('lattice')}>lattice {sg.bravais}</button> + <button onClick={() => setPick('basis')}>basis</button></p>
        <section className="bgx-def">
          <h2 style={{ color: d.color }}>{d.title}</h2>
          {d.quote && (
            <p className="bgx-q">
              “{d.quote}”
              {d.src && (
                <>
                  {' '}
                  <a href={d.src[1]} target="_blank" rel="noreferrer">IUCr Online Dictionary: {d.src[0]} ↗</a>
                  {' · '}
                  <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>
                  {d.editNote ? ` (${d.editNote})` : ''}
                </>
              )}
            </p>
          )}
          <p><Ob>{d.body(m)}</Ob></p>
        </section>
        {selG && (
          <Stereogram matrices={m[selG]} basis={m.basis} color={`var(--${selG === 'H' ? 'lat' : selG === 'L' ? 'laue' : 'pt'})`}
            title={selG === 'H' ? 'Lattice group' : selG === 'L' ? 'Laue group' : 'Point group'} symbol={selG === 'H' ? m.holoPretty : selG === 'L' ? m.lauePretty : m.pgPretty}
            caption="" />
        )}
        {(sel === 'H' || sel === 'L' || sel === 'pos' || sel === 'int') && <More label="At the diffractometer: CrysAlisPro"><CrysAlisNote m={m} /></More>}
        {ex && <More label={`This example: ${ascii(ex.title)}`}><p>{ob(ex.text)}</p></More>}
        <span className="lx-copy">{COPYRIGHT}</span>
      </aside>
    </div>
  );
}
