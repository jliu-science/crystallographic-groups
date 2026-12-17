import React, { useCallback, useEffect, useState } from 'react';
import { SPACE_GROUP_BY_NUMBER } from '../crystallography/spaceGroups230.ts';
import type { SpaceGroupEntry } from '../crystallography/types.ts';
import {
  COMPARE_PAIRS,
  ELEMENT_BY_ID,
  ELEMENT_FAMILIES,
  SYMMETRY_ELEMENTS,
  type ElementSpec,
} from '../data/symmetryElementsCatalog.ts';
import { ItaGlyph, RestrictionDiagram } from '../components/ItaGlyph.tsx';
import { More } from '../components/More.tsx';
import { COPYRIGHT } from '../components/SimShell.tsx';
import { SingleElement3D } from '../components/SingleElement3D.tsx';
import { ob, obs } from '../lib/ob.tsx';

type Mode = 'explore' | 'compare';
type GroupFilter = 'all' | 'P' | 'G';

/** Live one-line narration of what just happened on step `step` of `spec`. */
function stepNote(spec: ElementSpec, step: number): string {
  const closed = step >= spec.cycleSteps;
  const hand = Math.pow(spec.det, step) > 0 ? 'same hand (R)' : 'mirrored hand (L)';

  if (spec.id === 'inv') {
    return step === 1
      ? 'Step 1 of 2 · Sent straight through the centre — hand reversed (R → L).'
      : 'Step 2 of 2 · Back at the exact starting point and hand (1̄² = 1).';
  }
  if (spec.id === 'm') {
    return step === 1
      ? 'Step 1 of 2 · Reflected across the plane — hand reversed (R → L).'
      : 'Step 2 of 2 · Reflected back onto copy 0 (m² = 1).';
  }
  if (spec.kind === 'glide') {
    if (step === 1) {
      return spec.id === 'e'
        ? 'Step 1 of 2 · Reflected and slid along ½b (ghost shows the companion ½c glide on the same plane).'
        : 'Step 1 of 2 · Reflected across the plane (R → L), then slid along the glide vector.';
    }
    return spec.id === 'd'
      ? 'Step 2 of 2 · Hand restored (R), shifted by ½(a + c) — a lattice centring vector.'
      : 'Step 2 of 2 · Hand restored (R), shifted by one full lattice repeat along the plane.';
  }
  if (spec.kind === 'rotation') {
    const deg = step * spec.stepDeg;
    if (closed) return `Step ${step} of ${spec.cycleSteps} · Full 360° turn — closes right back onto copy 0.`;
    return `Step ${step} of ${spec.cycleSteps} · Turned ${deg}° around the axis (${hand}).`;
  }
  if (spec.kind === 'screw') {
    const deg = Math.abs(step * spec.stepDeg);
    const dir = spec.stepDeg > 0 ? 'right-handed' : 'left-handed';
    const reps = spec.screwRepeats ?? 1;
    if (closed) {
      return `Step ${step} of ${spec.cycleSteps} · Same orientation as copy 0, climbed +${reps} T — only possible in a periodic lattice.`;
    }
    return `Step ${step} of ${spec.cycleSteps} · ${dir} turn ${deg}° + axial slide (${hand}).`;
  }
  // Rotoinversion: call out the famous intermediate powers!
  if (spec.id === '3bar') {
    if (step === 3) return 'Step 3 of 6 · (3̄)³ = 1̄ — pure inversion through the centre!';
    if (closed) return 'Step 6 of 6 · Closed back onto copy 0 (order 6, centrosymmetric).';
    return `Step ${step} of 6 · Turn 120°, then invert through the white dot (${hand}).`;
  }
  if (spec.id === '4bar') {
    if (step === 2) return 'Step 2 of 4 · (4̄)² = 2 — pure 180° rotation, NOT inversion 1̄!';
    if (closed) return 'Step 4 of 4 · Closed back onto copy 0 (order 4, non-centrosymmetric).';
    return `Step ${step} of 4 · Turn 90°, then invert through the white dot (${hand}).`;
  }
  if (spec.id === '6bar') {
    if (step === 3) return 'Step 3 of 6 · (6̄)³ = m — lands across the horizontal mirror (6̄ ≡ 3/m)!';
    if (closed) return 'Step 6 of 6 · Closed back onto copy 0 (order 6, non-centrosymmetric).';
    return `Step ${step} of 6 · Turn 60°, then invert through the white dot (${hand}).`;
  }
  return `Step ${step} of ${spec.cycleSteps}.`;
}

export function ElementsPage({
  setSg,
  initialElement,
}: {
  setSg: (s: SpaceGroupEntry) => void;
  initialElement?: string;
}) {
  const [mode, setMode] = useState<Mode>('explore');
  const [filter, setFilter] = useState<GroupFilter>('all');
  const [selId, setSelId] = useState<string>(() => (initialElement && ELEMENT_BY_ID.has(initialElement) ? initialElement : '4_1'));
  const [pairId, setPairId] = useState<string>(COMPARE_PAIRS[0].id);

  // Playback state for Explore mode
  const [step, setStep] = useState(1);
  const [playCycle, setPlayCycle] = useState(true);
  const [paused, setPaused] = useState(false);
  const [stepSettled, setStepSettled] = useState(false);
  const [animEpoch, setAnimEpoch] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);

  // Playback state for Compare mode
  const [cmpStep, setCmpStep] = useState(1);
  const [cmpPlay, setCmpPlay] = useState(true);
  const [cmpPaused, setCmpPaused] = useState(false);
  const [cmpSettled, setCmpSettled] = useState(false);
  const [cmpEpoch, setCmpEpoch] = useState(0);

  const spec = ELEMENT_BY_ID.get(selId) ?? SYMMETRY_ELEMENTS[0];
  const pair = COMPARE_PAIRS.find((p) => p.id === pairId) ?? COMPARE_PAIRS[0];
  const leftSpec = ELEMENT_BY_ID.get(pair.leftId)!;
  const rightSpec = ELEMENT_BY_ID.get(pair.rightId)!;
  const cmpMax = Math.max(leftSpec.cycleSteps, rightSpec.cycleSteps);

  const isPlaying = !paused && (playCycle || !stepSettled);
  const cmpIsPlaying = !cmpPaused && (cmpPlay || !cmpSettled);

  const pickElement = useCallback((id: string) => {
    setSelId(id);
    setMode('explore');
    setStep(1);
    setPlayCycle(true);
    setPaused(false);
    setStepSettled(false);
    setAnimEpoch((e) => e + 1);
  }, []);

  useEffect(() => {
    if (initialElement && ELEMENT_BY_ID.has(initialElement)) {
      pickElement(initialElement);
    }
  }, [initialElement, pickElement]);

  const toggleExplorePlay = useCallback(() => {
    if (isPlaying) {
      setPaused(true);
    } else {
      setPaused(false);
      setPlayCycle(true);
      setStepSettled(false);
    }
  }, [isPlaying]);

  const toggleCmpPlay = useCallback(() => {
    if (cmpIsPlaying) {
      setCmpPaused(true);
    } else {
      setCmpPaused(false);
      setCmpPlay(true);
      setCmpSettled(false);
    }
  }, [cmpIsPlaying]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && t.closest('button, a, select, input, textarea, summary, [role="dialog"]')) return;
      e.preventDefault();
      if (mode === 'explore') toggleExplorePlay();
      else toggleCmpPlay();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, toggleExplorePlay, toggleCmpPlay]);

  const handleApply = () => {
    setPlayCycle(false);
    setPaused(false);
    setStepSettled(false);
    setStep((s) => (s >= spec.cycleSteps ? 1 : s + 1));
    setAnimEpoch((e) => e + 1);
  };

  const handleReset = () => {
    setPlayCycle(false);
    setPaused(false);
    setStepSettled(false);
    setStep(1);
    setAnimEpoch((e) => e + 1);
  };

  const handleExploreSettled = useCallback(() => {
    setStepSettled(true);
  }, []);

  const handleAutoAdvance = useCallback(() => {
    setStepSettled(false);
    setStep((s) => (s >= spec.cycleSteps ? 1 : s + 1));
    setAnimEpoch((e) => e + 1);
  }, [spec.cycleSteps]);

  const handleCmpApply = () => {
    setCmpPlay(false);
    setCmpPaused(false);
    setCmpSettled(false);
    setCmpStep((s) => (s >= cmpMax ? 1 : s + 1));
    setCmpEpoch((e) => e + 1);
  };

  const handleCmpReset = () => {
    setCmpPlay(false);
    setCmpPaused(false);
    setCmpSettled(false);
    setCmpStep(1);
    setCmpEpoch((e) => e + 1);
  };

  const handleCmpSettled = useCallback(() => {
    setCmpSettled(true);
  }, []);

  const handleCmpAdvance = useCallback(() => {
    setCmpSettled(false);
    setCmpStep((s) => (s >= cmpMax ? 1 : s + 1));
    setCmpEpoch((e) => e + 1);
  }, [cmpMax]);

  const openInAtlas = (sgNo: number, elSym: string) => {
    const target = SPACE_GROUP_BY_NUMBER.get(sgNo);
    if (target) setSg(target);
    window.location.hash = `#/atlas?sg=${sgNo}&el=${encodeURIComponent(elSym)}`;
  };

  const partner = spec.enantiomorph ? ELEMENT_BY_ID.get(spec.enantiomorph) : undefined;
  const nP = SYMMETRY_ELEMENTS.filter((e) => !e.hasTranslation).length;
  const nG = SYMMETRY_ELEMENTS.filter((e) => e.hasTranslation).length;

  return (
    <div className="atx ax-sun elx">
      <header className="ax-top">
        <a className="lx-back" href="#/">← Home</a>
        <h1>Symmetry elements</h1>
        <div className="ax-tools">
          <div className="ax-filters">
            <button className={mode === 'explore' ? 'on' : ''} onClick={() => setMode('explore')}>
              All elements <span>{SYMMETRY_ELEMENTS.length}</span>
            </button>
            <button
              className={mode === 'compare' ? 'on' : ''}
              onClick={() => { setMode('compare'); setCmpStep(1); setCmpPlay(true); setCmpPaused(false); setCmpSettled(false); setCmpEpoch((e) => e + 1); }}
            >
              Compare pairs <span>3</span>
            </button>
          </div>

          {mode === 'explore' ? (
            <div className="ax-filters elx-subf">
              <button className={filter === 'all' ? 'on' : ''} onClick={() => setFilter('all')}>All</button>
              <button className={filter === 'P' ? 'on' : ''} onClick={() => setFilter(filter === 'P' ? 'all' : 'P')}>
                Point group P <span>{nP}</span>
              </button>
              <button className={filter === 'G' ? 'on' : ''} onClick={() => setFilter(filter === 'G' ? 'all' : 'G')}>
                Space group G only <span>{nG}</span>
              </button>
            </div>
          ) : (
            <div className="ax-filters elx-subf">
              {COMPARE_PAIRS.map((p) => (
                <button
                  key={p.id}
                  className={pairId === p.id ? 'on' : ''}
                  onClick={() => { setPairId(p.id); setCmpStep(1); setCmpPlay(true); setCmpPaused(false); setCmpSettled(false); setCmpEpoch((e) => e + 1); }}
                >
                  {ob(p.label)}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* ==================== DARK OPTICS STAGE ==================== */}
      {mode === 'explore' ? (
        <div className="ax-field ax-sunf elx-duo">
          {/* Left: ITA periodic table of symmetry elements */}
          <div className="elx-table">
            <div className="elx-thead">
              <span className="sx-k">Standard symbols</span>
              <span className="elx-tcount">{SYMMETRY_ELEMENTS.length} elements</span>
            </div>
            <div className="elx-groups">
              {ELEMENT_FAMILIES.map((fam) => {
                const list = SYMMETRY_ELEMENTS.filter((e) => e.family === fam.id);
                return (
                  <div key={fam.id} className="elx-fam">
                    <div className="elx-fam-h">
                      <b>{fam.title}</b>
                    </div>
                    <div className="elx-grid">
                      {list.map((el) => {
                        const dim =
                          (filter === 'P' && el.hasTranslation) ||
                          (filter === 'G' && !el.hasTranslation);
                        const on = el.id === spec.id;
                        return (
                          <button
                            key={el.id}
                            className={`elx-tile ${el.hasTranslation ? 'g' : 'p'} ${on ? 'on' : ''} ${dim ? 'dim' : ''}`}
                            onClick={() => pickElement(el.id)}
                            title={`${el.name} (${el.coords})`}
                          >
                            <ItaGlyph id={el.id} size={26} />
                            <span className="elx-sym">{ob(el.symbol)}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="sx-key elx-key">
              <span className="elx-key-i"><i className="kp" /> kept in P (molecules & crystals)</span>
              <span className="elx-key-i"><i className="kg" /> only in G (crystals)</span>
            </div>
          </div>

          {/* Right: 3D isolated element showcase */}
          <section className="elx-view">
            <header className="sx-head">
              <span className="sx-k">
                3D operation · step {step} of {spec.cycleSteps}
                {!isPlaying && <em className="sx-paused-tag"> · paused</em>}
              </span>
              <b>{obs(spec.symbol)}</b>
              <button
                className={`sx-q ${helpOpen ? 'on' : ''}`}
                onClick={() => setHelpOpen(!helpOpen)}
                aria-expanded={helpOpen}
                aria-label="How to read this 3D demo"
                title="How to read this 3D demo"
              >
                ?
              </button>
            </header>

            <div className="sx-cap elx-cap elx-cap-top" aria-live="polite">
              <b>{ob(spec.name)}</b>
              <span>{ob(stepNote(spec, step))}</span>
            </div>

            {helpOpen && (
              <div className="sx-help" role="dialog" aria-label="How to read this 3D demo">
                <button className="sx-x" onClick={() => setHelpOpen(false)} aria-label="Close">×</button>
                <h4>How to read this 3D view</h4>
                <p>One isolated symmetry element acting step by step on a chiral test molecule.</p>
                <dl>
                  <dt>Axes a, b, c</dt><dd>The 3D crystallographic triad in the lower-right corner rotates with the scene (c vertical; a, b at 120° for 3- and 6-fold axes, 90° otherwise).</dd>
                  <dt>Copy 0 (white)</dt><dd>The starting right-handed molecule (R). Its three coloured arms have different lengths so any mirror flip is immediately visible.</dd>
                  <dt>Mirrored hand (L)</dt><dd>After an odd number of improper steps (reflection, inversion, glide or rotoinversion), the molecule’s core turns blue-slate and its label switches from R to L. An even number brings it back to R.</dd>
                  <dt>Apply again</dt><dd>Applies the exact same operation one more time, leaving every earlier copy behind so you can watch the full orbit close (or climb +1 lattice repeat T).</dd>
                  <dt>Lattice repeat T</dt><dd>For screw axes, blue rings mark 0 and 1 T (up to 3 T for 6₃). A screw closes only modulo T — proving why screws cannot exist in isolated molecules.</dd>
                  <dt>View</dt><dd>Drag to orbit, scroll to zoom. Click any example space group on the right to see this element inside a full 3D unit cell.</dd>
                </dl>
              </div>
            )}

            <div className="elx-stage">
              <SingleElement3D
                spec={spec}
                step={step}
                playCycle={playCycle}
                paused={paused}
                animEpoch={animEpoch}
                onStepSettled={handleExploreSettled}
                onStepFinished={handleAutoAdvance}
              />
            </div>

            <select className="element-picker" aria-label="Symmetry element" value={spec.id} onChange={event => pickElement(event.target.value)}>
              {SYMMETRY_ELEMENTS.map(el => <option key={el.id} value={el.id}>{el.symbol} · {el.name}</option>)}
            </select>
            <div className="elx-bar">
              <button className="elx-btn primary" onClick={handleApply}>
                {step >= spec.cycleSteps ? '↺ Start cycle again' : `Apply again (+1 → ${step + 1}/${spec.cycleSteps})`}
              </button>
              <button
                type="button"
                className={`elx-btn ${isPlaying ? 'on' : ''}`}
                onClick={toggleExplorePlay}
                aria-pressed={!isPlaying}
                title={isPlaying ? 'Pause at current moment (Space)' : 'Resume operation (Space)'}
              >
                {isPlaying ? '❚❚ Pause' : '▶ Play'}
              </button>
              <button className="elx-btn" onClick={handleReset}>Reset</button>
              <span className="elx-hand-pill">
                <i className="hr" /> R (start)
                {spec.det < 0 && <><i className="hl" /> L (mirror image)</>}
              </span>
            </div>
          </section>
        </div>
      ) : (
        /* ==================== COMPARE PAIRS MODE ==================== */
        <div className="ax-field ax-sunf elx-cmp">
          <div className="elx-cmp-grid">
            {[
              { s: leftSpec, st: Math.min(cmpStep, leftSpec.cycleSteps), capped: cmpStep > leftSpec.cycleSteps },
              { s: rightSpec, st: Math.min(cmpStep, rightSpec.cycleSteps), capped: cmpStep > rightSpec.cycleSteps },
            ].map(({ s, st, capped }, idx) => (
              <section key={s.id} className="elx-cmp-card">
                <header className="sx-head">
                  <ItaGlyph id={s.id} size={22} />
                  <span className="sx-k">
                    {s.hasTranslation ? 'Space group G only' : 'Point group P'}
                    {idx === 0 && !cmpIsPlaying && <em className="sx-paused-tag"> · paused</em>}
                  </span>
                  <b>{obs(s.symbol)}</b>
                </header>
                <div className="sx-cap elx-cap elx-cap-top">
                  <b>{ob(s.name)}</b>
                  <span>
                    {capped
                      ? `Already closed at step ${s.cycleSteps} — back at copy 0 while ${rightSpec.symbol} continues.`
                      : ob(stepNote(s, st))}
                  </span>
                </div>
                <div className="elx-stage">
                  <SingleElement3D
                    spec={s}
                    step={st}
                    playCycle={cmpPlay}
                    paused={cmpPaused}
                    animEpoch={cmpEpoch}
                    compact
                    onStepSettled={idx === 1 ? handleCmpSettled : undefined}
                    onStepFinished={idx === 1 ? handleCmpAdvance : undefined}
                  />
                </div>
              </section>
            ))}
          </div>

          <div className="elx-bar elx-cmp-bar">
            <button className="elx-btn primary" onClick={handleCmpApply}>
              {cmpStep >= cmpMax ? '↺ Start comparison again' : `Apply both (+1 → ${cmpStep + 1}/${cmpMax})`}
            </button>
            <button
              type="button"
              className={`elx-btn ${cmpIsPlaying ? 'on' : ''}`}
              onClick={toggleCmpPlay}
              aria-pressed={!cmpIsPlaying}
              title={cmpIsPlaying ? 'Pause at current moment (Space)' : 'Resume comparison (Space)'}
            >
              {cmpIsPlaying ? '❚❚ Pause' : '▶ Play'}
            </button>
            <button className="elx-btn" onClick={handleCmpReset}>Reset</button>
            <span className="elx-hand-pill">
              <i className="hr" /> R (same hand)
              {(leftSpec.det < 0 || rightSpec.det < 0) && <><i className="hl" /> L (mirrored hand)</>}
            </span>
          </div>
        </div>
      )}

      {/* ==================== RIGHT EDITORIAL DOSSIER ==================== */}
      <aside className="ax-insp elx-insp">
        {mode === 'explore' ? (
          <>
            <div className="ax-no">
              {spec.hasTranslation ? 'Space group G' : 'Point group P'} · {spec.det > 0 ? 'proper (same hand)' : 'improper (flips hand)'}
            </div>
            <div className="elx-hero">
              <div className="elx-hero-glyph">
                <ItaGlyph id={spec.id} size={38} color={spec.hasTranslation ? '#9e3e2a' : '#5b4370'} hollowFill="#ffffff" />
              </div>
              <div>
                <div className="ax-big elx-big">{obs(spec.symbol)}</div>
                <div className="elx-subname">{ob(spec.name)}</div>
              </div>
            </div>

            <p className="elx-def">{ob(spec.definition)}</p>

            <dl className="elx-facts">
              <div><dt>Map</dt><dd className="mono">{ob(spec.coords)}</dd></div>
              <div><dt>In P</dt><dd>{ob(spec.inPointGroup)}</dd></div>
              <div><dt>Diffraction</dt><dd>{ob(spec.diffraction)}</dd></div>
            </dl>

            <p className="ax-props">
              order {spec.cycleSteps}{spec.hasTranslation ? ' (mod T)' : ''} · {spec.det > 0 ? 'same hand' : 'R ↔ L'} · {spec.hasTranslation ? 'crystals only' : 'molecules & crystals'}
            </p>

            {partner && (
              <p className="ax-partner">
                Opposite hand: <button onClick={() => pickElement(partner.id)}>{obs(partner.symbol)}</button>
              </p>
            )}

            <div className="elx-ex-block">
              <div className="elx-ex-title">See in a 3D unit cell</div>
              <div className="ax-go">
                {spec.examples.map((ex) => (
                  <button key={ex.no} onClick={() => openInAtlas(ex.no, ex.el)}>
                    <b>{obs(ex.hm)}</b>
                    <span className="elx-ex-meta">No. {ex.no}</span>
                  </button>
                ))}
              </div>
            </div>

            <More label="Seitz symbol & notes">
              <p className="mono" style={{ marginBottom: 6 }}>Seitz: {ob(spec.seitz)} · det = {spec.det > 0 ? '+1' : '−1'}</p>
              {spec.note && <p style={{ marginBottom: 8 }}>{ob(spec.note)}</p>}
              <p style={{ marginBottom: 6 }}>Only n ∈ {'{1, 2, 3, 4, 6}'} satisfy 1 + 2 cos(2π/n) ∈ ℤ in a periodic lattice:</p>
              <RestrictionDiagram />
            </More>
          </>
        ) : (
          <>
            <div className="ax-no">Compare · {ob(pair.label)}</div>
            <div className="ax-big elx-cmp-title">{ob(pair.label)}</div>
            <div className="elx-subname">{pair.headline}</div>
            <p className="elx-def">{ob(pair.summary)}</p>

            <dl className="elx-facts elx-cmp-facts">
              {pair.bullets.map(([k, v]) => (
                <div key={k}><dt>{k}</dt><dd>{ob(v)}</dd></div>
              ))}
            </dl>

            <div className="elx-ex-block">
              <div className="elx-ex-title">Inspect alone</div>
              <div className="ax-go">
                <button onClick={() => pickElement(leftSpec.id)}>
                  <b>{obs(leftSpec.symbol)}</b><span className="elx-ex-meta">{ob(leftSpec.name)}</span>
                </button>
                <button onClick={() => pickElement(rightSpec.id)}>
                  <b>{obs(rightSpec.symbol)}</b><span className="elx-ex-meta">{ob(rightSpec.name)}</span>
                </button>
              </div>
            </div>

            <More label="Why no 5-fold or 7-fold?">
              <p style={{ marginBottom: 6 }}>In a periodic lattice, 2 cos(2π/n) must be an integer — allowing only 1, 2, 3, 4 and 6.</p>
              <RestrictionDiagram />
            </More>
          </>
        )}

        <span className="lx-copy">{COPYRIGHT}</span>
      </aside>
    </div>
  );
}
