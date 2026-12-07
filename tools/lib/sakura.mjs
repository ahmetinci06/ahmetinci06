// Cherry blossom shapes shared by every scene. Few elements per flower: SVG images
// redraw everything on every change, so element count is drawing time.
import { n } from './svg.mjs';

/** One petal as cubic segments: base at the origin, tip pointing up, with the notch sakura petals have. Height 20. */
const PETAL_CMDS = [
  ['M', 0, 0],
  ['C', -5, -2, -8.6, -9, -7.2, -14.6],
  ['C', -6.2, -18.4, -4.2, -20.1, -2.5, -19.8],
  ['L', 0, -17.1],
  ['L', 2.5, -19.8],
  ['C', 4.2, -20.1, 6.2, -18.4, 7.2, -14.6],
  ['C', 8.6, -9, 5, -2, 0, 0],
  ['Z'],
];

function petalPath(angleDeg = 0, lift = 0) {
  const a = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const tf = (x, y) => {
    const yy = y - lift;
    return `${n(x * cos - yy * sin, 2)} ${n(x * sin + yy * cos, 2)}`;
  };
  return PETAL_CMDS.map(([c, ...v]) => {
    if (c === 'Z') return 'Z';
    const pts = [];
    for (let i = 0; i < v.length; i += 2) pts.push(tf(v[i], v[i + 1]));
    return `${c}${pts.join(' ')}`;
  }).join('');
}

export const PETAL = petalPath();

/**
 * Gradients and symbols: #sk-petal (one petal, for falling petals), #sk-flower
 * (five petals, radius ~19, four elements in all) and #sk-bud (a closed bud).
 */
export function sakuraDefs({ light = '#ffe9f2', mid = '#ffb3d1', deep = '#ff5c9d', heart = '#c2185b', pollen = '#ffd36b' } = {}) {
  const five = Array.from({ length: 5 }, (_, i) => petalPath(i * 72, 1.2)).join('');
  let filaments = '';
  let anthers = '';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    const r = i % 2 ? 4.6 : 5.6;
    const x = n(Math.cos(a) * r, 2);
    const y = n(Math.sin(a) * r, 2);
    filaments += `M0 0L${x} ${y}`;
    anthers += `M${x} ${y}h0`;
  }
  return [
    `<linearGradient id="sk-petal-fill" x1="0" y1="0" x2="0" y2="-20" gradientUnits="userSpaceOnUse">`,
    `<stop offset="0" stop-color="${deep}"/><stop offset=".35" stop-color="${mid}"/><stop offset="1" stop-color="${light}"/></linearGradient>`,
    `<radialGradient id="sk-flower-fill" cx="0" cy="0" r="21" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${deep}"/><stop offset=".33" stop-color="${mid}"/><stop offset="1" stop-color="${light}"/></radialGradient>`,
    `<radialGradient id="sk-bud-fill" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></radialGradient>`,
    `<path id="sk-petal" d="${PETAL}" fill="url(#sk-petal-fill)"/>`,
    `<symbol id="sk-flower" overflow="visible"><path d="${five}" fill="url(#sk-flower-fill)"/><path d="${filaments}" stroke="${heart}" stroke-width=".7" stroke-linecap="round"/><path d="${anthers}" stroke="${pollen}" stroke-width="1.8" stroke-linecap="round"/><circle r="1.6" fill="${heart}"/></symbol>`,
    `<symbol id="sk-bud" overflow="visible"><path d="M0 0C-3.2-2-4-7-2.4-10.5C-1.4-12.6 1.4-12.6 2.4-10.5C4-7 3.2-2 0 0Z" fill="url(#sk-bud-fill)"/></symbol>`,
  ].join('');
}
