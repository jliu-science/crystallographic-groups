import React, { useEffect, useMemo, useState } from 'react';
import { SPACE_GROUP_BY_NUMBER } from './crystallography/spaceGroups230.ts';
import { buildUnitCellAtoms, type MotifMode } from './crystallography/symmetryEngine.ts';
import type { DispersionPreset, ElementSym } from './crystallography/scattering.ts';
import type { SpaceGroupEntry, Vec3 } from './crystallography/types.ts';
import { EXAMPLES, groupModel } from './lib/model.ts';
import { BackgroundPage } from './pages/BackgroundPage.tsx';
import { BoldHome } from './pages/BoldHome.tsx';
import { StrategySim } from './pages/StrategySim.tsx';
import { SymmetryLayers } from './pages/SymmetryLayers.tsx';
import { ReciprocalLayer, type Slice } from './components/ReciprocalLayer.tsx';
import { RealSpace } from './components/RealSpace.tsx';
import { LabPage } from './pages/LabPage.tsx';
import { AtlasPage } from './pages/AtlasPage.tsx';
import { ElementsPage } from './pages/ElementsPage.tsx';
import { mountSuiteTheme } from './lib/suiteTheme.ts';

type Route = 'home' | 'elements' | 'idea' | 'symmetry' | 'lab' | 'lab4' | 'atlas3' | 'strategy' | 'atlas' | 'symmetry5';
const ROUTES: Route[] = ['home', 'elements', 'idea', 'symmetry', 'lab', 'lab4', 'atlas3', 'strategy', 'atlas', 'symmetry5'];

function parseHash(): { route: Route; sg?: number; el?: string } {
  const h = window.location.hash.replace(/^#\/?/, '');
  const [path, query] = h.split('?');
  const route = (ROUTES.includes(path as Route) ? path : 'home') as Route;
  const params = query ? new URLSearchParams(query) : null;
  const sg = params ? Number(params.get('sg')) : undefined;
  const el = params?.get('el') ?? undefined;
  return { route, sg: sg && sg >= 1 && sg <= 230 ? sg : undefined, el };
}

export default function App() {
  const first = EXAMPLES[0];
  const [route, setRoute] = useState<Route>(() => parseHash().route);
  const [elParam, setElParam] = useState<string | undefined>(() => parseHash().el);
  const initialGroup = route === 'atlas' || route === 'atlas3' ? 53 : first.sg;
  const chosen = React.useRef(parseHash().sg !== undefined || initialGroup === 53);
  const [sg, setSgState] = useState<SpaceGroupEntry>(() => SPACE_GROUP_BY_NUMBER.get(parseHash().sg ?? initialGroup)!);
  const [motif, setMotif] = useState<MotifMode>(first.motif);
  const [wyckoff, setWyckoff] = useState<Vec3>(first.wyckoff);
  const [slice, setSlice] = useState<Slice>(first.slice);
  const [anomalous, setAnomalous] = useState(false);
  const [elems, setElems] = useState<[ElementSym, ElementSym, ElementSym]>(['Br', 'C', 'O']);
  const [radiation, setRadiation] = useState<DispersionPreset>('strong');
  const [hoverOp, setHoverOp] = useState<string | null>(null);

  useEffect(() => {
    const on = () => {
      const p = parseHash();
      setRoute(p.route);
      setElParam(p.el);
      if (p.sg || (!chosen.current && (p.route === 'atlas' || p.route === 'atlas3'))) {
        chosen.current = true;
        setSgState(SPACE_GROUP_BY_NUMBER.get(p.sg ?? 53)!);
        setHoverOp(null);
      }
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  useEffect(() => {
    mountSuiteTheme();
    const raf = requestAnimationFrame(() => mountSuiteTheme());
    return () => cancelAnimationFrame(raf);
  }, [route]);

  const setSg = (s: SpaceGroupEntry) => {
    chosen.current = true;
    setSgState(s);
    setElParam(undefined);
    if (motif === 'bare') setMotif('chiral');
    setHoverOp(null);
  };
  const loadExample = (i: number) => {
    chosen.current = true;
    const e = EXAMPLES[i];
    setSgState(SPACE_GROUP_BY_NUMBER.get(e.sg)!);
    setMotif(e.motif);
    setWyckoff(e.wyckoff);
    setSlice(e.slice);
    setAnomalous(false);
    setHoverOp(null);
  };

  const m = useMemo(() => groupModel(sg), [sg]);
  const atoms = useMemo(() => buildUnitCellAtoms(sg, motif, wyckoff, 1, elems, radiation), [sg, motif, wyckoff, elems, radiation]);

  switch (route) {
    case 'elements':
      return <ElementsPage setSg={setSg} initialElement={elParam} />;
    case 'idea':
      return <BackgroundPage sg={sg} setSg={setSg} loadExample={loadExample} />;
    case 'symmetry':
    case 'symmetry5':
      return <SymmetryLayers sg={sg} setSg={setSg} motif={motif} setMotif={setMotif} wyckoff={wyckoff} loadExample={loadExample} elems={elems} radiation={radiation} />;
    case 'strategy':
      return <StrategySim dark sg={sg} setSg={setSg} />;
    case 'lab':
    case 'lab4':
      return (
        <LabPage variant="c" sg={sg} setSg={setSg} m={m} loadExample={loadExample} hoverOp={hoverOp} onHoverOp={setHoverOp}
          crystal={<RealSpace m={m} atoms={atoms} motif={motif} onMotif={setMotif} wyckoff={wyckoff} onWyckoff={setWyckoff} hoverOp={hoverOp} onHoverOp={setHoverOp} elems={elems} onElems={setElems} radiation={radiation} onRadiation={setRadiation} />}
          pattern={<ReciprocalLayer m={m} atoms={atoms} slice={slice} onSlice={setSlice} anomalous={anomalous} onAnomalous={setAnomalous} />} />
      );
    case 'atlas':
    case 'atlas3':
      return <AtlasPage sg={sg} setSg={setSg} variant="sun" focusElement={elParam} />;
    default:
      return <BoldHome />;
  }
}
