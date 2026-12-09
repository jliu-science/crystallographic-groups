// Canvas / three.js / SVG colours written in code: the dark stages use the brightened mineral palette.
const MAP: Record<string, string> = {
  '#7fb2ff': '#7ea3c4', '#4fdcaa': '#6cb8a6', '#c99bff': '#b399d4', '#ff7a55': '#dc7b62', '#ffb547': '#d4a56a',
  '#ff4d3d': '#e0604a', '#ffffff': '#f0ede6', '#eef0f3': '#f0ede6', '#e6e9ed': '#f0ede6', '#c4cad3': '#e2ddd3',
  '#8b94a3': '#7a7770', '#7d8591': '#8e8a82', '#353b45': '#3a3a3e', '#3a4049': '#393d48', '#2a2f37': '#282b33',
  '#1f5fae': '#7ea3c4', '#0b0d10': '#0e0f11', '#13805e': '#6cb8a6', '#7a3fb0': '#b399d4', '#c23a22': '#dc7b62',
};
/** palette colour: maps an original hex to the site palette */
export const pc = (h: string) => MAP[h.toLowerCase()] ?? h;
export const pcRGB = (h: string) => { const x = pc(h); return [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)); };
