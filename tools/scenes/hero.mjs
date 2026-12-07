// The banner: Tokyo at night, Fuji under the moon, a cherry branch across it,
// petals in the wind, and the name as a neon sign.
import { advance, textPath } from '../lib/font.mjs';
import { jp, mono, neon } from '../lib/fonts.mjs';
import { rng } from '../lib/rand.mjs';
import { sakuraDefs } from '../lib/sakura.mjs';
import { FPS, grid, steps, timing } from '../lib/motion.mjs';
import { document, n, REDUCED_MOTION } from '../lib/svg.mjs';

const W = 1200;
const H = 440;
const PINK = '#ff3b7f';
const CYAN = '#00e5ff';
const VIOLET = '#a78bfa';
const AMBER = '#f5b342';

const MOON = { x: 968, y: 128, r: 58 };
const FAR_BASE = 372;
const NEAR_BASE = 394;
const TEXT_X = 84;

export const TYPED_LINES = [
  'I build software, firmware and AI systems.',
  'founder · Sylvan AI',
  'embedded · STM32 · CAN bus · AVT Racing',
  '10 web experiments live at ainc.dev/lab',
];

/* ---------- geometry ---------- */

/** Catmull-Rom through the points, sampled `per` times per segment. */
function smooth(points, per = 8) {
  const out = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    for (let s = 0; s < per; s += 1) {
      const t = s / per;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), p1[2] + (p2[2] - p1[2]) * t]);
    }
  }
  out.push(points.at(-1));
  return out;
}

/** A tapered limb as one closed outline. points: [x, y, width]. */
function limb(points) {
  const pts = smooth(points);
  const left = [];
  const right = [];
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[Math.max(0, i - 1)];
    const b = pts[Math.min(pts.length - 1, i + 1)];
    let nx = -(b[1] - a[1]);
    let ny = b[0] - a[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    const half = pts[i][2] / 2;
    left.push([pts[i][0] + nx * half, pts[i][1] + ny * half]);
    right.push([pts[i][0] - nx * half, pts[i][1] - ny * half]);
  }
  const ring = [...left, ...right.reverse()];
  return `M${ring.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
}

/** Point and direction at fraction t along a polyline of [x, y, w]. */
function along(points, t) {
  const pts = smooth(points);
  const lengths = [0];
  for (let i = 1; i < pts.length; i += 1) lengths.push(lengths[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const target = t * lengths.at(-1);
  let i = 1;
  while (i < pts.length - 1 && lengths[i] < target) i += 1;
  const a = pts[i - 1];
  const b = pts[i];
  const k = (target - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  return { x: a[0] + dx * k, y: a[1] + dy * k, w: a[2] + (b[2] - a[2]) * k, nx: -dy / len, ny: dx / len };
}

/* ---------- sky ---------- */

function stars(r) {
  const bright = [];
  const dim = [];
  let twinkle = '';
  for (let i = 0; i < 86; i += 1) {
    const x = r.range(12, W - 12);
    const y = r.range(10, 300);
    if (Math.hypot(x - MOON.x, y - MOON.y) < MOON.r + 26) continue;
    const size = r.range(0.45, 1.5);
    const o = r.range(0.25, 0.9);
    if (i % 4 === 0) {
      twinkle += `<circle class="tw" cx="${n(x)}" cy="${n(y)}" r="${n(size + 0.25, 2)}" style="${timing({ dur: grid(r.range(2.4, 6.2)), delay: grid(r.range(0, 6)) })}"/>`;
    } else {
      (o > 0.55 ? bright : dim).push(`M${n(x - size, 2)} ${n(y)}a${n(size, 2)} ${n(size, 2)} 0 1 0 ${n(size * 2, 2)} 0a${n(size, 2)} ${n(size, 2)} 0 1 0 -${n(size * 2, 2)} 0`);
    }
  }
  return `<path d="${bright.join('')}" fill="#fff" opacity=".85"/><path d="${dim.join('')}" fill="#fff" opacity=".4"/><g fill="#ffe6f2">${twinkle}</g>`;
}

function moon() {
  const craters = [
    [-18, -14, 9],
    [14, 6, 12],
    [-6, 22, 6],
    [22, -20, 5],
  ]
    .map(([dx, dy, rr]) => `<circle cx="${MOON.x + dx}" cy="${MOON.y + dy}" r="${rr}"/>`)
    .join('');
  return [
    `<circle class="halo" cx="${MOON.x}" cy="${MOON.y}" r="230" fill="url(#moon-halo)"/>`,
    `<circle cx="${MOON.x}" cy="${MOON.y}" r="${MOON.r}" fill="url(#moon-fill)"/>`,
    `<g fill="#ff9cc6" opacity=".22">${craters}</g>`,
  ].join('');
}

function clouds(r) {
  const band = (cx, cy, span, cls) => {
    let e = '';
    for (let i = 0; i < 4; i += 1) {
      e += `<ellipse cx="${n(cx + (i - 1.5) * span * 0.28 + r.range(-12, 12))}" cy="${n(cy + r.range(-5, 5))}" rx="${n(span * r.range(0.22, 0.32))}" ry="${n(r.range(7, 12))}"/>`;
    }
    return `<g class="${cls}" fill="url(#cloud)">${e}</g>`;
  };
  return band(985, 162, 230, 'drift-a');
}

function fuji() {
  // Concave slopes, flat summit. Snow follows the same curves.
  const left = (t) => [610 + (852 - 610) * t, FAR_BASE - (FAR_BASE - 222) * Math.pow(t, 1.9)];
  const right = (t) => [1132 - (1132 - 880) * t, FAR_BASE - (FAR_BASE - 222) * Math.pow(t, 1.9)];
  const steps = 24;
  const l = Array.from({ length: steps + 1 }, (_, i) => left(i / steps));
  const rr = Array.from({ length: steps + 1 }, (_, i) => right(i / steps)).reverse();
  const body = `M${[...l, ...rr].map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
  // Snow: from the summit down to about y = 262 with a ragged edge.
  const snowT = Math.pow((FAR_BASE - 262) / (FAR_BASE - 222), 1 / 1.9);
  const capL = Array.from({ length: 9 }, (_, i) => left(snowT + ((1 - snowT) * i) / 8));
  const capR = Array.from({ length: 9 }, (_, i) => right(1 - ((1 - snowT) * i) / 8));
  const [lx] = capL[0];
  const [rx] = capR.at(-1);
  const teeth = [];
  const count = 9;
  for (let i = count - 1; i >= 1; i -= 1) {
    const x = lx + ((rx - lx) * i) / count;
    teeth.push([x, 262 + (i % 2 ? 9 : -3) + (i % 3 === 0 ? 4 : 0)]);
  }
  const cap = `M${[...capL, ...capR, ...teeth].map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
  return `<path d="${body}" fill="url(#fuji)"/><path d="${cap}" fill="url(#snow)" opacity=".62"/>`;
}

function tower() {
  const x = 1150;
  const top = 196;
  let lines = `M${x - 13} ${FAR_BASE}L${x - 3} ${top}M${x + 13} ${FAR_BASE}L${x + 3} ${top}M${x} ${top}V176`;
  let side = 0;
  for (let y = FAR_BASE - 6; y > top + 8; y -= 13) {
    const k = (FAR_BASE - y) / (FAR_BASE - top);
    const half = 13 - 10 * k;
    const k2 = (FAR_BASE - (y - 13)) / (FAR_BASE - top);
    const half2 = 13 - 10 * k2;
    lines += side ? `M${n(x - half)} ${y}L${n(x + half2)} ${y - 13}` : `M${n(x + half)} ${y}L${n(x - half2)} ${y - 13}`;
    side = 1 - side;
  }
  lines += `M${x - 9} 300H${x + 9}M${x - 6} 252H${x + 6}`;
  const light = (y, delay) =>
    `<g class="beacon" style="animation-delay:${delay}s"><circle cx="${x}" cy="${y}" r="7" fill="#ff2d55" opacity=".28"/><circle cx="${x}" cy="${y}" r="2.1" fill="#ff5a7a"/></g>`;
  return `<path d="${lines}" stroke="#2a1d4d" stroke-width="1.5" stroke-linecap="round"/>${light(176, 0)}${light(252, -1.2)}`;
}

/* ---------- city ---------- */

function skyline(r, { base, from, to, heightAt, minW, maxW, windowP, windowSize, gapP }) {
  const blocks = [];
  let x = from;
  while (x < to) {
    const w = r.range(minW, maxW);
    const [lo, hi] = heightAt(x + w / 2);
    const h = r.range(lo, hi);
    blocks.push({ x, w, h, top: base - h, roof: r.pick(['flat', 'flat', 'flat', 'step', 'step', 'mast']) });
    x += w + (r.chance(gapP) ? r.range(2, 8) : 0);
  }
  let shape = '';
  const lit = { amber: '', cyan: '', pink: '' };
  const flicker = [];
  for (const b of blocks) {
    shape += `M${n(b.x)} ${base}V${n(b.top)}H${n(b.x + b.w)}V${base}Z`;
    if (b.roof === 'step' && b.w > 22) {
      const sw = b.w * r.range(0.35, 0.6);
      const sx = b.x + r.range(3, b.w - sw - 3);
      shape += `M${n(sx)} ${n(b.top)}v-${n(r.range(5, 12))}h${n(sw)}V${n(b.top)}Z`;
    }
    if (b.roof === 'mast') {
      const mx = b.x + b.w * r.range(0.3, 0.7);
      shape += `M${n(mx - 0.8)} ${n(b.top)}v-${n(r.range(10, 22))}h1.6V${n(b.top)}Z`;
    }
    const [ww, wh] = windowSize;
    const cols = Math.floor((b.w - 6) / (ww + 4));
    const rows = Math.floor((b.h - 10) / (wh + 5));
    if (cols < 1 || rows < 1) continue;
    const offX = b.x + (b.w - (cols * (ww + 4) - 4)) / 2;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        if (!r.chance(windowP)) continue;
        const wx = offX + col * (ww + 4);
        const wy = b.top + 7 + row * (wh + 5);
        const tone = r.next();
        const key = tone < 0.5 ? 'amber' : tone < 0.75 ? 'cyan' : 'pink';
        if (flicker.length < 14 && r.chance(0.06)) {
          flicker.push({ x: wx, y: wy, key });
          continue;
        }
        lit[key] += `M${n(wx)} ${n(wy)}h${ww}v${wh}h-${ww}Z`;
      }
    }
  }
  return { shape, lit, flicker };
}

const WINDOW_COLORS = { amber: '#ffc46b', cyan: '#7ef3ff', pink: '#ff8cc0' };

function windowsMarkup({ lit, flicker }, r, opacity) {
  let out = '';
  for (const key of Object.keys(lit)) {
    if (lit[key]) out += `<path d="${lit[key]}" fill="${WINDOW_COLORS[key]}" opacity="${opacity}"/>`;
  }
  for (const f of flicker) {
    out += `<rect class="flick" x="${n(f.x)}" y="${n(f.y)}" width="4" height="5" fill="${WINDOW_COLORS[f.key]}" opacity="${opacity}" style="animation-duration:${n(grid(r.range(4.5, 12)), 4)}s;animation-delay:-${n(grid(r.range(0, 10)), 4)}s"/>`;
  }
  return out;
}

/** A vertical sign hanging off a building, two characters tall. */
function verticalSign({ x, y, text, color, glow, size, cls }) {
  const chars = [...text];
  const pad = 7;
  const w = size + pad * 2;
  const h = chars.length * (size + 4) + pad * 2 - 4;
  let glyphs = '';
  chars.forEach((c, i) => {
    glyphs += textPath(jp, c, { x: x + w / 2, y: y + pad + size * 0.88 + i * (size + 4), size, anchor: 'middle' }).d;
  });
  const body = [
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="#0d0716" stroke="${color}" stroke-width="1.6"/>`,
    `<rect x="${x - 3}" y="${y - 3}" width="${w + 6}" height="${h + 6}" rx="6" fill="none" stroke="${color}" stroke-width="5" opacity=".16"/>`,
    `<use href="#${cls}-g" stroke="${color}" stroke-width="6" stroke-linejoin="round" opacity=".22"/>`,
    `<use href="#${cls}-g" fill="${glow}" stroke="${color}" stroke-width="1.1" stroke-linejoin="round"/>`,
  ].join('');
  return { defs: `<path id="${cls}-g" d="${glyphs}"/>`, markup: `<g class="${cls}">${body}</g>`, w, h };
}

function city(r) {
  const far = skyline(r, {
    base: FAR_BASE,
    from: -10,
    to: W + 10,
    heightAt: (x) => (x < 700 ? [24, 76] : x < 1010 ? [30, 84] : [40, 118]),
    minW: 18,
    maxW: 54,
    windowP: 0.16,
    windowSize: [3, 4],
    gapP: 0.35,
  });
  const near = skyline(r, {
    base: NEAR_BASE,
    from: -10,
    to: W + 10,
    heightAt: (x) => (x < 700 ? [18, 64] : [28, 96]),
    minW: 26,
    maxW: 78,
    windowP: 0.26,
    windowSize: [4, 5],
    gapP: 0.2,
  });
  // Two taller buildings carry the signs.
  const heroBlocks = `M812 ${NEAR_BASE}V242H860V${NEAR_BASE}ZM834 242v-14h10v14ZM1100 ${NEAR_BASE}V272H1158V${NEAR_BASE}Z`;
  let heroWindows = '';
  for (let y = 252; y < NEAR_BASE - 10; y += 10) {
    for (let x = 818; x < 856; x += 8) if (r.chance(0.3)) heroWindows += `M${x} ${y}h4v5h-4Z`;
    for (let x = 1106; x < 1154; x += 8) if (y > 280 && r.chance(0.3)) heroWindows += `M${x} ${y}h4v5h-4Z`;
  }
  const signA = verticalSign({ x: 792, y: 256, text: '夜桜', color: PINK, glow: '#ffe3f0', size: 26, cls: 'sign-a' });
  const signB = verticalSign({ x: 1088, y: 286, text: '電脳', color: CYAN, glow: '#e0fdff', size: 21, cls: 'sign-b' });
  return {
    markup: [
      `<path d="${far.shape}" fill="#1a1236"/>`,
      windowsMarkup(far, r, 0.42),
      `<path d="${near.shape}" fill="#0b0818"/>`,
      windowsMarkup(near, r, 0.72),
      `<path d="${heroBlocks}" fill="#0a0716"/>`,
      `<path d="${heroWindows}" fill="#ffc46b" opacity=".55"/>`,
      signA.markup,
      signB.markup,
    ].join(''),
    defs: signA.defs + signB.defs,
    signs: [
      { x: 792, y: 256, w: signA.w, h: signA.h, color: PINK },
      { x: 1088, y: 286, w: signB.w, h: signB.h, color: CYAN },
    ],
  };
}

function street(r, signs) {
  let streaks = '';
  for (let i = 0; i < 22; i += 1) {
    const color = r.pick([PINK, CYAN, AMBER, VIOLET, PINK]);
    const x = r.range(0, W - 40);
    const y = r.range(NEAR_BASE + 5, H - 4);
    const w = r.range(12, 110);
    const anim = i % 3 === 0 ? ` class="shimmer" style="${timing({ dur: grid(r.range(2.5, 5.5)), delay: grid(r.range(0, 5)) })}"` : '';
    streaks += `<rect${anim} x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(r.range(0.8, 2), 2)}" rx="1" fill="${color}" opacity="${n(r.range(0.12, 0.32), 2)}"/>`;
  }
  // Sign reflections: a soft column of the sign colour under each sign.
  const reflections = signs
    .map((s) => `<rect x="${s.x + 2}" y="${NEAR_BASE + 3}" width="${s.w - 4}" height="${H - NEAR_BASE}" fill="${s.color}" opacity=".2" mask="url(#fade-down)"/>`)
    .join('');
  return `<rect y="${NEAR_BASE}" width="${W}" height="${H - NEAR_BASE}" fill="url(#street)"/><path d="M0 ${NEAR_BASE}.5H${W}" stroke="${PINK}" stroke-opacity=".35"/>${reflections}${streaks}`;
}

/* ---------- sakura ---------- */

const BRANCHES = {
  main: [
    [1216, 16, 17],
    [1150, 30, 14],
    [1090, 52, 12],
    [1035, 66, 10],
    [985, 84, 8.5],
    [940, 104, 7],
    [900, 118, 5.4],
    [866, 128, 3.8],
    [846, 131, 2.4],
    [834, 130, 1.3],
  ],
  down: [
    [1090, 54, 7],
    [1078, 76, 5.6],
    [1058, 100, 4.5],
    [1036, 126, 3.5],
    [1016, 150, 2.5],
    [1004, 168, 1.6],
    [998, 180, 1],
  ],
  up: [
    [986, 84, 4.6],
    [972, 66, 3.6],
    [956, 50, 2.6],
    [940, 39, 1.8],
    [926, 33, 1],
  ],
  low: [
    [902, 118, 3.4],
    [893, 136, 2.5],
    [885, 152, 1.7],
    [879, 166, 1],
  ],
  tip: [
    [1150, 30, 5],
    [1160, 54, 3.6],
    [1166, 76, 2.4],
    [1168, 92, 1.2],
  ],
};

function sakuraBranch(r) {
  const limbs = Object.values(BRANCHES).map(limb).join('');
  const twigs = [];
  const flowers = [];
  const glows = [];
  const plan = { main: 15, down: 7, up: 5, low: 4, tip: 4 };
  for (const [name, count] of Object.entries(plan)) {
    const pts = BRANCHES[name];
    for (let i = 0; i < count; i += 1) {
      const t = name === 'main' ? 0.16 + (0.82 * i) / count + r.range(-0.02, 0.02) : 0.12 + (0.86 * i) / count + r.range(-0.03, 0.03);
      const p = along(pts, Math.min(0.99, t));
      const side = r.chance(0.5) ? 1 : -1;
      const reach = p.w / 2 + r.range(3, 9);
      const cx = p.x + p.nx * reach * side;
      const cy = p.y + p.ny * reach * side;
      if (cx < 838) continue;
      if (Math.hypot(cx - MOON.x, cy - MOON.y) < MOON.r + 4 && r.chance(0.7)) continue;
      twigs.push(`M${n(p.x)} ${n(p.y)}L${n(cx)} ${n(cy)}`);
      if (flowers.length % 2 === 0) glows.push(`<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r.range(26, 38))}"/>`);
      const bunch = r.int(1, 3);
      for (let k = 0; k < bunch; k += 1) {
        const fx = cx + r.range(-9, 9);
        const fy = cy + r.range(-8, 8);
        const s = r.range(0.42, 0.82) * (name === 'main' ? 1 : 0.9);
        flowers.push(`<use href="#sk-flower" transform="translate(${n(fx)} ${n(fy)}) rotate(${n(r.range(0, 72))}) scale(${n(s, 2)})"/>`);
      }
      if (r.chance(0.6)) {
        const bx = cx + r.range(-12, 12);
        const by = cy + r.range(-10, 10);
        flowers.push(`<use href="#sk-bud" transform="translate(${n(bx)} ${n(by)}) rotate(${n(r.range(-160, 160))}) scale(${n(r.range(0.6, 0.95), 2)})"/>`);
      }
    }
  }
  return [
    `<g class="sway">`,
    `<g class="bloom" fill="url(#bloom-glow)">${glows.join('')}</g>`,
    `<path d="${twigs.join('')}" stroke="#2a1426" stroke-width="1.2" stroke-linecap="round"/>`,
    `<path d="${limbs}" fill="#1a0d1c" stroke="#4a2440" stroke-width=".8" stroke-opacity=".7"/>`,
    flowers.join(''),
    `</g>`,
  ].join('');
}

const FALLS = [
  [-320, 560],
  [-430, 600],
  [-520, 560],
  [-610, 620],
  [-260, 520],
  [-700, 600],
];

function petals(r, { count, spawn, scale, opacity }) {
  let out = '';
  for (let i = 0; i < count; i += 1) {
    const [x0, y0] = spawn(i);
    const fall = r.int(0, FALLS.length - 1);
    const dur = grid(r.range(11, 19));
    const swing = grid(r.range(2.4, 4.4));
    const turn = grid(r.range(2.8, 6.5), 4);
    // Where the petal rests when motion is reduced: spread over the scene.
    const sx = r.range(40, W - 40) - x0;
    const sy = r.range(30, H - 60) - y0;
    out += [
      `<g transform="translate(${n(x0)} ${n(y0)})">`,
      `<g class="fall f${fall}" transform="translate(${n(sx)} ${n(sy)})" style="${timing({ dur, delay: grid(r.range(0, dur)) })}">`,
      `<g class="drift d${r.int(0, 2)}" style="${timing({ dur: swing, delay: grid(r.range(0, 4)) })}">`,
      `<g class="spin" style="${timing({ dur: turn, delay: grid(r.range(0, 6)), segments: 4, reverse: r.chance(0.5) })}">`,
      `<use href="#sk-petal" transform="scale(${n(scale * r.range(0.75, 1.15), 2)})" opacity="${opacity}"/>`,
      `</g></g></g></g>`,
    ].join('');
  }
  return out;
}

/* ---------- text ---------- */

function neonName() {
  const name = textPath(neon, 'AHMET ALPEREN INCI', { x: TEXT_X - 4, y: 212, size: 72, tracking: 0.03 });
  const last = name.glyphs.at(-1);
  const rest = name.glyphs.slice(0, -1).map((g) => g.d).join('');
  const layers = (id) =>
    [
      `<use href="#${id}" stroke="${PINK}" stroke-width="8" stroke-linejoin="round" opacity=".24"/>`,
      `<use href="#${id}" stroke="#ff6fa5" stroke-width="3.2" stroke-linejoin="round" opacity=".55"/>`,
      `<use href="#${id}" fill="#fff0f6" stroke="#ffb3d1" stroke-width=".9"/>`,
    ].join('');
  return {
    defs: `<path id="name-a" d="${rest}"/><path id="name-b" d="${last.d}"/>`,
    markup: `<g class="glow">${layers('name-a')}<g class="broken">${layers('name-b')}</g></g>`,
    width: name.width,
  };
}

function eyebrow() {
  const kana = textPath(jp, 'アフメト・アルペレン・インジ', { x: TEXT_X, y: 128, size: 21, tracking: 0.12 });
  return {
    defs: `<path id="kana" d="${kana.d}"/>`,
    markup: `<use href="#kana" stroke="${PINK}" stroke-width="4" stroke-linejoin="round" opacity=".18"/><use href="#kana" fill="#ff8fbe"/>`,
  };
}

/**
 * A typed line that cycles through TYPED_LINES. Each character is its own outline that
 * switches on at its moment; the line clears at once when its turn ends. CSS only.
 * With reduced motion the first line just stands.
 */
function typing() {
  const size = 25;
  const baseline = 266;
  const cw = advance(mono, 'a', size);
  const prompt = textPath(mono, '>', { x: TEXT_X, y: baseline, size }).d;
  const x0 = TEXT_X + cw * 2;
  const TYPE = 2; // frames per character
  const HOLD = 66; // frames the full line stays
  const GAP = 9; // frames of empty line between turns
  const LEAD = 9; // frames before the first character
  const slots = TYPED_LINES.map((line) => LEAD + [...line].length * TYPE + HOLD);
  const cycle = slots.reduce((a, b) => a + b + GAP, 0); // frames
  const C = cycle / FPS;
  const longest = Math.max(...slots);
  const pct = (frames) => n((frames * 100) / cycle, 4);
  let css = '';
  // A character shows from its moment for `longest` frames; its line hides it when the turn ends.
  css += `@keyframes ch { 0% { opacity: 1; } ${pct(longest)}% { opacity: 0; } 100% { opacity: 0; } }`;
  let markup = '';
  let start = 0;
  TYPED_LINES.forEach((line, li) => {
    const chars = [...line];
    css += `@keyframes ln${li} { 0% { opacity: 1; } ${pct(slots[li])}% { opacity: 0; } 100% { opacity: 0; } }`;
    css += `@keyframes cu${li} { 0% { transform: translateX(0); } ${pct(LEAD)}% { transform: translateX(0); } ${pct(LEAD + chars.length * TYPE)}% { transform: translateX(${n(chars.length * cw, 2)}px); } 100% { transform: translateX(${n(chars.length * cw, 2)}px); } }`;
    const laid = textPath(mono, line, { x: x0, y: baseline, size });
    let glyphs = '';
    laid.glyphs.forEach((g, k) => {
      if (!g.d) return;
      const at = start + LEAD + (k + 1) * TYPE; // frame the character appears
      glyphs += `<path class="ch" d="${g.d}" style="animation-delay:-${n((cycle - at) / FPS, 4)}s"/>`;
    });
    const delay = `-${n(((cycle - start) % cycle) / FPS, 4)}s`;
    // The cursor steps one character per TYPE frames: steps(TYPE) would be wrong here,
    // so its typing segment is split in one step per character.
    markup += [
      `<g class="ln" style="animation-name:ln${li};animation-delay:${delay}">`,
      glyphs,
      `<g class="cu" style="animation-name:cu${li};animation-delay:${delay};animation-timing-function:steps(${chars.length}, end)"><rect class="blink" x="${n(x0 + 2, 2)}" y="${baseline - 21}" width="${n(cw * 0.62, 2)}" height="25" rx="1.5" fill="${CYAN}"/></g>`,
      `</g>`,
    ].join('');
    start += slots[li] + GAP;
  });
  css = `.ch, .ln { animation: ${n(C, 4)}s steps(1, end) infinite; opacity: 0; } .ln { animation-name: ln0; } .ch { animation-name: ch; } .cu { animation: cu0 ${n(C, 4)}s steps(1, end) infinite; }` + css;
  const first = textPath(mono, TYPED_LINES[0], { x: x0, y: baseline, size }).d;
  const firstWidth = [...TYPED_LINES[0]].length * cw;
  return {
    css,
    defs: '',
    markup: [
      `<path d="${prompt}" fill="${PINK}"/>`,
      `<g class="rm-hide" fill="#d4fbff">${markup}</g>`,
      `<g class="rm-show"><path d="${first}" fill="#d4fbff"/><rect x="${n(x0 + firstWidth + 2, 2)}" y="${baseline - 21}" width="${n(cw * 0.62, 2)}" height="25" rx="1.5" fill="${CYAN}"/></g>`,
    ].join(''),
  };
}

/* ---------- document ---------- */

const STYLE = () => `
.tw { animation: tw 4s ${steps(4)} infinite alternate; }
@keyframes tw { from { opacity: .12; } to { opacity: 1; } }
.halo { animation: halo 7s ${steps(7)} infinite alternate; }
@keyframes halo { from { opacity: .78; } to { opacity: 1; } }
.drift-a { animation: drift 46s ${steps(46)} infinite alternate; }
@keyframes drift { from { transform: translateX(-34px); } to { transform: translateX(34px); } }
.beacon { animation: beacon 2.5s steps(1, end) infinite; }
@keyframes beacon { 0% { opacity: 1; } 50% { opacity: .12; } }
.flick { animation: flick 8s steps(1, end) infinite; }
@keyframes flick { 0%, 46%, 49%, 53%, 100% { opacity: .72; } 47% { opacity: .05; } 48% { opacity: .6; } 50%, 52% { opacity: .1; } }
.sign-a { animation: sign 9s steps(1, end) infinite; }
.sign-b { animation: sign 6.5s steps(1, end) -2.25s infinite; }
@keyframes sign { 0%, 70%, 72.4%, 74%, 100% { opacity: 1; } 71% { opacity: .2; } 71.6% { opacity: .85; } 73% { opacity: .3; } }
.shimmer { transform-box: fill-box; transform-origin: center; animation: shimmer 4s ${steps(4)} infinite alternate; }
@keyframes shimmer { from { transform: scaleX(.55); opacity: .08; } to { transform: scaleX(1.1); opacity: .34; } }
.sway { transform-origin: 1216px 18px; animation: sway 6.5s ${steps(6.5)} infinite alternate; }
@keyframes sway { from { transform: rotate(-.7deg); } to { transform: rotate(.55deg); } }
.bloom { animation: bloom 5.5s ${steps(5.5)} infinite alternate; }
@keyframes bloom { from { opacity: .55; } to { opacity: 1; } }
.fall { animation-name: f0; animation-iteration-count: infinite; }
.f0 { animation-name: f0; } .f1 { animation-name: f1; } .f2 { animation-name: f2; }
.f3 { animation-name: f3; } .f4 { animation-name: f4; } .f5 { animation-name: f5; }
${FALLS.map(([dx, dy], i) => `@keyframes f${i} { from { transform: translate(0, 0); } to { transform: translate(${dx}px, ${dy}px); } }`).join('\n')}
.drift { animation-iteration-count: infinite; animation-direction: alternate; }
.d0 { animation-name: d0; } .d1 { animation-name: d1; } .d2 { animation-name: d2; }
@keyframes d0 { from { transform: translateX(-10px); } to { transform: translateX(10px); } }
@keyframes d1 { from { transform: translateX(-17px); } to { transform: translateX(17px); } }
@keyframes d2 { from { transform: translate(-24px, -6px); } to { transform: translate(24px, 6px); } }
.spin { transform-box: fill-box; transform-origin: center; animation: spin 5s ${steps(5, 4)} infinite; }
@keyframes spin { 0% { transform: rotate(0) scaleX(1); } 25% { transform: rotate(90deg) scaleX(.22); } 50% { transform: rotate(180deg) scaleX(1); } 75% { transform: rotate(270deg) scaleX(.22); } 100% { transform: rotate(360deg) scaleX(1); } }
.glow { animation: glow 3.5s ${steps(3.5)} infinite alternate; }
@keyframes glow { from { opacity: .86; } to { opacity: 1; } }
.broken { animation: broken 6.5s steps(1, end) infinite; }
@keyframes broken { 0%, 80%, 82.6%, 84.4%, 100% { opacity: 1; } 81% { opacity: .1; } 81.8% { opacity: .9; } 83.4% { opacity: .2; } }
.blink { animation: blink 1s steps(1, end) infinite; }
@keyframes blink { 50% { opacity: 0; } }
.scan { animation: scan 7s ${steps(7)} infinite; }
@keyframes scan { from { transform: translateY(-90px); } to { transform: translateY(${H + 10}px); } }
.rm-show { display: none; }
${REDUCED_MOTION}`;

export function hero() {
  const r = rng(20261207);
  const built = city(r);
  const type = typing();
  const name = neonName();
  const brow = eyebrow();
  const defs = [
    `<clipPath id="card"><rect width="${W}" height="${H}" rx="22"/></clipPath>`,
    `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04030b"/><stop offset=".45" stop-color="#0c0a24"/><stop offset=".72" stop-color="#22103e"/><stop offset=".88" stop-color="#46154f"/><stop offset="1" stop-color="#1c0a26"/></linearGradient>`,
    `<radialGradient id="horizon" cx="600" cy="${FAR_BASE}" r="620" gradientTransform="matrix(1 0 0 .26 0 ${n(FAR_BASE * 0.74)})" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${PINK}" stop-opacity=".34"/><stop offset="1" stop-color="${PINK}" stop-opacity="0"/></radialGradient>`,
    `<radialGradient id="moon-fill" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#fff7fb"/><stop offset=".6" stop-color="#ffdcea"/><stop offset="1" stop-color="#ffb8d5"/></radialGradient>`,
    `<radialGradient id="moon-halo"><stop offset=".25" stop-color="#ff8cbf" stop-opacity=".34"/><stop offset=".5" stop-color="#ff5c9d" stop-opacity=".1"/><stop offset="1" stop-color="#ff5c9d" stop-opacity="0"/></radialGradient>`,
    `<radialGradient id="cloud"><stop offset="0" stop-color="#c79be6" stop-opacity=".2"/><stop offset="1" stop-color="#b98be0" stop-opacity="0"/></radialGradient>`,
    `<linearGradient id="fuji" x1="0" y1="222" x2="0" y2="${FAR_BASE}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#33205c"/><stop offset="1" stop-color="#1a1035"/></linearGradient>`,
    `<linearGradient id="snow" x1="0" y1="222" x2="0" y2="272" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ffe3ef"/><stop offset="1" stop-color="#e996c0"/></linearGradient>`,
    `<linearGradient id="street" x1="0" y1="${NEAR_BASE}" x2="0" y2="${H}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#140b24"/><stop offset="1" stop-color="#06040c"/></linearGradient>`,
    `<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>`,
    `<mask id="fade-down" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#fade)"/></mask>`,
    `<radialGradient id="bloom-glow"><stop offset="0" stop-color="#ff7eb6" stop-opacity=".3"/><stop offset="1" stop-color="#ff7eb6" stop-opacity="0"/></radialGradient>`,
    `<pattern id="lines" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#000" opacity=".28"/></pattern>`,
    `<linearGradient id="scan-band" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#bff7ff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
    `<radialGradient id="vignette" cx=".5" cy=".46" r=".75"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient>`,
    `<linearGradient id="rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${PINK}"/><stop offset=".55" stop-color="${VIOLET}"/><stop offset="1" stop-color="${CYAN}"/></linearGradient>`,
    sakuraDefs(),
    type.defs,
    name.defs,
    brow.defs,
    built.defs,
  ].join('');

  const backPetals = petals(r, {
    count: 18,
    spawn: (i) => (i % 2 === 0 ? [r.range(380, 1180), -26] : [W + 26, r.range(10, 190)]),
    scale: 0.62,
    opacity: 0.78,
  });
  const frontPetals = petals(r, {
    count: 9,
    spawn: (i) => (i % 2 === 0 ? [r.range(520, 1180), -30] : [W + 30, r.range(20, 170)]),
    scale: 0.95,
    opacity: 1,
  });

  const body = [
    `<g clip-path="url(#card)">`,
    `<rect width="${W}" height="${H}" fill="url(#sky)"/>`,
    `<rect y="240" width="${W}" height="${H - 240}" fill="url(#horizon)"/>`,
    stars(r),
    moon(),
    clouds(r),
    tower(),
    fuji(),
    built.markup,
    street(r, built.signs),
    `<g>${backPetals}</g>`,
    sakuraBranch(r),
    brow.markup,
    name.markup,
    type.markup,
    `<g>${frontPetals}</g>`,
    `<rect class="scan" width="${W}" height="80" fill="url(#scan-band)"/>`,
    `<rect width="${W}" height="${H}" fill="url(#lines)" opacity=".5"/>`,
    `<rect width="${W}" height="${H}" fill="url(#vignette)"/>`,
    `</g>`,
    `<rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="21.5" stroke="url(#rim)" stroke-width="1.5" opacity=".6"/>`,
  ].join('\n');

  return document({
    width: W,
    height: H,
    title: 'Ahmet Alperen Inci',
    desc: 'A night city under a pink moon, Mount Fuji behind it, a cherry branch across the moon and petals blowing past a neon sign that reads Ahmet Alperen Inci. Below it, a typed line cycles: I build software, firmware and AI systems; founder of Sylvan AI; embedded work on STM32 and CAN bus at AVT Racing; ten web experiments live at ainc.dev/lab.',
    style: type.css + STYLE(),
    defs,
    body,
  });
}
