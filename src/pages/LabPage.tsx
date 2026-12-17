import React from 'react';
import { ascii, ob, obs } from '../lib/ob.tsx';
import { SPACE_GROUPS_230, SPACE_GROUP_BY_NUMBER } from '../crystallography/spaceGroups230.ts';
import type { SpaceGroupEntry } from '../crystallography/types.ts';
import { describeOp, EXAMPLES, KIND_COLOR, type GroupModel } from '../lib/model.ts';
import { COPYRIGHT } from '../components/SimShell.tsx';
import { pointImage } from '../components/RealSpace.tsx';
import { More } from '../components/More.tsx';

/**
 * Diffraction Lab as one instrument: crystal on the left, its diffraction layer on the right, and the symmetry
 * operations as the spine that connects them. Above: the space group and the four groups it implies; below: one
 * sentence that reads the current state. No cards; the two pictures are the page.
 */
export function LabPage({ sg, setSg, m, loadExample, hoverOp, onHoverOp, crystal, pattern, variant = 'a' }: {
  variant?: 'a' | 'b' | 'c';
  sg: SpaceGroupEntry;
  setSg: (s: SpaceGroupEntry) => void;
  m: GroupModel;
  loadExample: (i: number) => void;
  hoverOp: string | null;
  onHoverOp: (id: string | null) => void;
  crystal: React.ReactNode;
  pattern: React.ReactNode;
}) {
  const ex = EXAMPLES.find((e) => e.sg === sg.number);
  const ladder: { k: string; name: string; sym: string; n: number; cls: string }[] = [
    { k: 'H', name: 'Lattice group', sym: m.holoPretty, n: m.H.length, cls: 'lat' },
    { k: 'L', name: 'Laue group', sym: m.lauePretty, n: m.L.length, cls: 'laue' },
    { k: 'P', name: 'Point group', sym: m.pgPretty, n: m.P.length, cls: 'pt' },
    { k: 'G', name: 'Space group', sym: sg.hmPretty, n: m.ops.length, cls: 'sg' },
  ];
  const step = (d: number) => setSg(SPACE_GROUP_BY_NUMBER.get(((sg.number - 1 + d + 230) % 230) + 1)!);
  return (
    <div className={`labx lv-${variant}`}>
      <header className="lx-top">
        <div className="lx-tl"><a className="lx-back" href="#/">← Home</a><b>Diffraction lab</b></div>
        <div className="lx-sg">
          <button className="lx-step" onClick={() => step(-1)} aria-label="Previous space group">‹</button>
          <div className="lx-sym">
            <span className="lx-big">{obs(sg.hmPretty)}</span>
            <label className="lx-no">
              No.
              <select value={sg.number} onChange={(e) => setSg(SPACE_GROUP_BY_NUMBER.get(Number(e.target.value))!)}>
                {SPACE_GROUPS_230.map((s) => <option key={s.number} value={s.number}>{s.number}. {ascii(s.hmPretty)}</option>)}
              </select>
            </label>
          </div>
          <button className="lx-step" onClick={() => step(1)} aria-label="Next space group">›</button>
        </div>
        <ol className="lx-ladder">
          {ladder.map((g, i) => (
            <li key={g.k} className={`lx-g g-${g.cls}`}>
              {i > 0 && <span className="lx-sup" aria-hidden>⊇</span>}
              <span className="lx-k">{g.k}</span>
              <span className="lx-gs"><b>{obs(g.sym)}</b><small>{g.name} · order {g.n}</small></span>
            </li>
          ))}
        </ol>
        <nav className="lx-ex">
          <span>Try</span>
          {EXAMPLES.map((e, i) => (
            <button key={e.sg} className={e.sg === sg.number ? 'on' : ''} title={e.tag} onClick={() => loadExample(i)}>{ob(e.title)}</button>
          ))}
        </nav>
      </header>

      <section className="lx-stage lx-left">
        <div className="lx-cap"><b>Crystal</b><span>one cell and its neighbours</span></div>
        {crystal}
      </section>

      <aside className="lx-spine">
        <div className="lx-cap"><b>Operations</b><span>{m.ops.length} per cell</span></div>
        <ol className="lx-ops" title="Point at an operation to light up the copy it makes">
          {m.ops.map((op, i) => (
            <li key={op.id} className={hoverOp === op.id ? 'on' : ''} onMouseEnter={() => onHoverOp(op.id)} onMouseLeave={() => onHoverOp(null)}>
              <span className="lx-i">{i + 1}</span>
              <span className="lx-dot" style={{ background: KIND_COLOR[op.kind] }} />
              <span className="lx-op">
                <b>{ob(describeOp(op))}</b>
                <code>{op.xyz}</code>
              </span>
              <span className="lx-pi" title="image in the point group">{ob(pointImage(op))}</span>
            </li>
          ))}
        </ol>
        <div className="lx-kinds">
          <span><i style={{ background: 'var(--sg)' }} />screw, glide</span>
          <span><i style={{ background: 'var(--pt)' }} />rotation, mirror</span>
          <span><i style={{ background: 'var(--laue)' }} />inversion</span>
          <span><i style={{ background: 'var(--lat)' }} />centring</span>
        </div>
      </aside>

      <section className="lx-stage lx-right">
        <div className="lx-cap"><b>Diffraction</b><span>spot area ∝ |F|² (illustrative scattering)</span></div>
        {pattern}
      </section>

      <footer className="lx-read">
        <More className="up" label="Why these four groups?"><p>
          {ex ? ob(ex.text) : <>
            The lattice alone has <b className="c-lat">{obs(m.holoPretty)}</b> ({m.H.length} operations), so that is the symmetry of the spot positions.
            The basis keeps point group <b className="c-pt">{obs(m.pgPretty)}</b>; Friedel’s law adds an inversion centre, so intensities show <b className="c-laue">{obs(m.lauePretty)}</b>.
            Screws and glides of <b className="c-sg">{obs(sg.hmPretty)}</b> show up as systematic absences, unless the centring already hides them (I2₁2₁2₁ and I222 have the same absences).
          </>}
        </p></More>
        <span className="lx-copy">{COPYRIGHT}</span>
      </footer>
    </div>
  );
}
