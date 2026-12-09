import React from 'react';

/**
 * Crystallographic bars. Symbols in the data use a combining macron (U+0304) or
 * overline (U+0305) after the digit, which many fonts draw as a raised dash after
 * the digit instead of over it. These helpers render a real overline instead.
 */
const BAR = /[̄̅]/;

function split(s: string): { t: string; bar: boolean }[] {
  const out: { t: string; bar: boolean }[] = [];
  let buf = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (BAR.test(ch)) continue;
    if (i + 1 < s.length && BAR.test(s[i + 1])) {
      if (buf) { out.push({ t: buf, bar: false }); buf = ''; }
      out.push({ t: ch, bar: true });
    } else buf += ch;
  }
  if (buf) out.push({ t: buf, bar: false });
  return out;
}

/** HTML: wrap barred characters in <span class="ob">. */
export function ob(s: string): React.ReactNode {
  if (!BAR.test(s)) return s;
  return split(s).map((p, i) => (p.bar ? <span key={i} className="ob">{p.t}</span> : <React.Fragment key={i}>{p.t}</React.Fragment>));
}

/** SVG: tspans with an overline. */
export function obSvg(s: string): React.ReactNode {
  if (!BAR.test(s)) return s;
  return split(s).map((p, i) => (p.bar ? <tspan key={i} style={{ textDecoration: 'overline' }}>{p.t}</tspan> : <tspan key={i}>{p.t}</tspan>));
}

/** HTML string for innerHTML (3D labels). */
export function obHtml(s: string): string {
  const esc = (x: string) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return split(s).map((p) => (p.bar ? `<span class="ob">${esc(p.t)}</span>` : esc(p.t))).join('');
}

/** Plain text (e.g. <option>): write the bar as a leading minus, P1̄ → P-1. */
export function ascii(s: string): string {
  return split(s).map((p) => (p.bar ? `-${p.t}` : p.t)).join('');
}

/** Recursively replace barred characters in string children of plain elements. */
export function Ob({ children }: { children: React.ReactNode }): React.ReactElement {
  const walk = (n: React.ReactNode): React.ReactNode => {
    if (typeof n === 'string') return ob(n);
    if (Array.isArray(n)) return n.map((c, i) => <React.Fragment key={i}>{walk(c)}</React.Fragment>);
    if (React.isValidElement(n) && typeof n.type === 'string') {
      const el = n as React.ReactElement<{ children?: React.ReactNode }>;
      if (el.props.children === undefined) return el;
      return React.cloneElement(el, undefined, walk(el.props.children));
    }
    if (React.isValidElement(n) && n.type === React.Fragment) {
      const el = n as React.ReactElement<{ children?: React.ReactNode }>;
      return <>{walk(el.props.children)}</>;
    }
    return n;
  };
  return <>{walk(children)}</>;
}

/** A crystallographic symbol (Hermann–Mauguin, op symbol): letters wrapped in <span class="L"> so a theme can set them
 *  in italic the way the International Tables do, digits upright. Bars as in ob(). */
export function obs(s: string): React.ReactNode {
  const parts = s.split(/([A-Za-z]+)/).filter(Boolean);
  return <span className="sym-s">{parts.map((p, i) => (/^[A-Za-z]+$/.test(p) ? <span key={i} className="L">{p}</span> : <React.Fragment key={i}>{ob(p)}</React.Fragment>))}</span>;
}
