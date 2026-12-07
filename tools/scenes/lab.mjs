// The lab card: the ten experiments on ainc.dev/lab, each as a tiny looping sketch.
// CSS animations only, all on the shared frame grid (see lib/motion.mjs).
import { textPath } from '../lib/font.mjs';
import { jpHeavy, monoBold } from '../lib/fonts.mjs';
import { FPS, sampled, steps } from '../lib/motion.mjs';
import { document, label as plain, MONO, n, REDUCED_MOTION, SANS } from '../lib/svg.mjs';
import { AMBER, CYAN, MINT, PINK, VIOLET } from './parts.mjs';

const W = 1200;
const PAD = 36;
const GAP = 20;
const COLS = 5;
const TILE_W = (W - PAD * 2 - GAP * (COLS - 1)) / COLS;
const PREVIEW_H = 124;
const TILE_H = 192;
const TOP = 92;
const H = TOP + TILE_H * 2 + GAP + 30;
const INK = '#e9ebf0';
const MUTED = '#8b919c';
const TILE_BG = '#0f1115';
const PALETTE = ['#7cf0b4', '#00e5ff', '#ff3b7f', '#a78bfa', '#f5b342', '#e9ebf0', '#38bdf8', '#fb7185', '#c084fc', '#facc15'];

export const EXPERIMENTS = [
  ['001', 'Liquid reveal', 'three.js · GLSL'],
  ['002', 'Depth flythrough', 'CSS 3D · ScrollTrigger'],
  ['003', 'Click momentum', 'three.js · cannon-es'],
  ['004', 'Particle knot', 'GPU particles'],
  ['005', 'Genie scroll', 'GLSL vertex bending'],
  ['006', 'Product flip', 'three.js · RoomEnvironment'],
  ['007', 'Tunnel', 'three.js · TubeGeometry'],
  ['008', 'Clip reveal', 'clip-path · ScrollTrigger'],
  ['009', 'Palette ring', 'CSS 3D · pointer events'],
  ['010', 'Agentic build', 'GSAP MotionPath'],
];

const CX = TILE_W / 2;
const CY = PREVIEW_H / 2;
const TAU = Math.PI * 2;
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const px = (v) => `${n(v, 2)}px`;

/** Inline animation for an element: `frames` long, split in `segments`, started `delayFrames` in. */
const run = (name, frames, segments, delayFrames = 0) =>
  `animation:${name} ${n(frames / FPS, 4)}s ${steps(frames / FPS, segments)} -${n(delayFrames / FPS, 4)}s infinite`;

/* Each sketch returns { css, svg } drawn in a TILE_W x PREVIEW_H box. */
const SKETCHES = [
  // 001 a liquid trail chasing a figure eight
  () => {
    const frames = 96;
    const seg = 24;
    const css = [
      sampled('l8x', seg, (u) => `translateX(${px(78 * Math.sin(TAU * u))})`),
      sampled('l8y', seg, (u) => `translateY(${px(32 * Math.sin(2 * TAU * u))})`),
    ].join('\n');
    let svg = '';
    for (let i = 0; i < 7; i += 1) {
      const color = i < 3 ? PINK : i < 5 ? VIOLET : CYAN;
      const lag = (96 - i * 3) % 96;
      svg += `<g style="${run('l8x', frames, seg, lag)}"><g style="${run('l8y', frames, seg, lag)}"><circle cx="${n(CX)}" cy="${CY}" r="${n(17 - i * 1.8)}" fill="${color}" opacity="${n(0.95 - i * 0.11, 2)}"/></g></g>`;
    }
    return { css, svg };
  },
  // 002 planes of content flying past
  () => {
    const css = `@keyframes zoom { 0% { transform: scale(.1); opacity: 0; } 25% { transform: scale(.46); opacity: 1; } 50% { transform: scale(.82); opacity: .66; } 75% { transform: scale(1.19); opacity: .33; } 100% { transform: scale(1.55); opacity: 0; } }`;
    let svg = '';
    for (let i = 0; i < 4; i += 1) {
      const color = [CYAN, VIOLET, PINK, MINT][i];
      svg += `<g class="box" style="${run('zoom', 72, 4, i * 18)}"><rect x="${n(CX - 70)}" y="${CY - 40}" width="140" height="80" rx="8" stroke="${color}" stroke-width="2"/><rect x="${n(CX - 54)}" y="${CY - 22}" width="60" height="6" rx="3" fill="${color}"/><rect x="${n(CX - 54)}" y="${CY - 8}" width="90" height="4" rx="2" fill="${color}" opacity=".5"/><rect x="${n(CX - 54)}" y="${CY + 2}" width="76" height="4" rx="2" fill="${color}" opacity=".5"/></g>`;
    }
    return { css, svg };
  },
  // 003 three shapes bouncing with a squash on impact
  () => {
    const floor = PREVIEW_H - 18;
    const seg = 18;
    const fall = 0.46;
    const squash = 0.12;
    const css = sampled('bounce', seg, (u) => {
      let y = 0;
      let sx = 1;
      let sy = 1;
      if (u < fall) y = -58 * (1 - (u / fall) ** 2);
      else if (u < fall + squash) {
        const k = Math.sin((Math.PI * (u - fall)) / squash);
        sx = 1 + 0.28 * k;
        sy = 1 - 0.3 * k;
      } else y = -58 * (1 - (1 - (u - fall - squash) / (1 - fall - squash)) ** 2);
      return `translateY(${px(y)}) scale(${n(sx, 3)}, ${n(sy, 3)})`;
    });
    const shapes = [
      `<circle cx="${n(CX - 56)}" cy="${floor - 14}" r="14" fill="${PINK}"/>`,
      `<rect x="${n(CX - 13)}" y="${floor - 26}" width="26" height="26" rx="4" fill="${CYAN}"/>`,
      `<path d="M${n(CX + 56)} ${floor - 28}L${n(CX + 72)} ${floor}H${n(CX + 40)}Z" fill="${AMBER}"/>`,
    ];
    const svg =
      `<path d="M${n(CX - 90)} ${floor}.5H${n(CX + 90)}" stroke="${MUTED}" stroke-opacity=".5"/>` +
      shapes.map((s, i) => `<g class="foot" style="${run('bounce', 36, seg, i * 9)}">${s}</g>`).join('');
    return { css, svg };
  },
  // 004 points running around a trefoil knot
  () => {
    const frames = 192;
    const seg = 48;
    const kx = (t) => 15 * (Math.sin(t) + 2 * Math.sin(2 * t));
    const ky = (t) => 13.5 * (Math.cos(t) - 2 * Math.cos(2 * t));
    const css = [sampled('kx', seg, (u) => `translateX(${px(kx(TAU * u))})`), sampled('ky', seg, (u) => `translateY(${px(ky(TAU * u))})`)].join('\n');
    const pts = [];
    for (let i = 0; i <= 90; i += 1) pts.push([CX + kx((i / 90) * TAU), CY + ky((i / 90) * TAU)]);
    let svg = `<path d="M${pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z" stroke="${VIOLET}" stroke-opacity=".22" stroke-width="5" stroke-linejoin="round"/>`;
    for (let i = 0; i < 24; i += 1) {
      svg += `<g style="${run('kx', frames, seg, i * 8)}"><g style="${run('ky', frames, seg, i * 8)}"><circle cx="${n(CX)}" cy="${CY}" r="${i % 3 ? 2 : 2.8}" fill="${i % 2 ? CYAN : VIOLET}"/></g></g>`;
    }
    return { css, svg };
  },
  // 005 a card that bends in a wave while the text beside it stays put
  () => {
    const x0 = CX - 70;
    const w = 76;
    const strips = 8;
    const top = 22;
    const h = 80 / strips;
    const seg = 12;
    let css = '';
    let svg = '';
    for (let k = 0; k < strips; k += 1) {
      const amp = 2 + k * 2.2;
      css += `${sampled(`bend${k}`, seg, (u) => `translateX(${px(-amp * Math.sin(TAU * u))}) scaleX(${n(1 - 0.012 * k * (1 - Math.cos(TAU * u)), 3)})`)}\n`;
      svg += `<rect class="box" x="${n(x0)}" y="${n(top + k * h)}" width="${w}" height="${n(h + 0.6)}" fill="url(#genie)" style="${run(`bend${k}`, 60, seg, 60 - k * 2)}"/>`;
    }
    const x1 = x0 + w;
    svg += [0, 1, 2, 3]
      .map((i) => `<rect x="${n(x1 + 16)}" y="${34 + i * 16}" width="${[58, 46, 54, 36][i]}" height="${i ? 4 : 7}" rx="2" fill="${i ? MUTED : INK}" opacity="${i ? 0.6 : 0.9}"/>`)
      .join('');
    return { css, svg };
  },
  // 006 a bottle turning once; its label changes while it is edge-on
  () => {
    const frames = 96;
    const seg = 24;
    // Turn: hold 8 frames, half a turn over 40, hold 8, the other half over 40.
    const angle = (f) => {
      if (f < 8) return 0;
      if (f < 48) return Math.PI * ease((f - 8) / 40);
      if (f < 56) return Math.PI;
      return Math.PI + Math.PI * ease((f - 56) / 40);
    };
    const edge = [28, 76].map((f) => n((f * 100) / frames, 4));
    const css = [
      sampled('turn', seg, (u) => `scaleX(${n(Math.cos(angle(u * frames)), 3)})`),
      `@keyframes side-a { 0% { opacity: 1; } ${edge[0]}% { opacity: 0; } ${edge[1]}% { opacity: 1; } }`,
      `@keyframes side-b { 0% { opacity: 0; } ${edge[0]}% { opacity: 1; } ${edge[1]}% { opacity: 0; } }`,
    ].join('\n');
    const bottle = `M${n(CX - 7)} 12h14v14c10 4 16 12 16 24v54c0 6-4 10-10 10h-26c-6 0-10-4-10-10v-54c0-12 6-20 16-24Z`;
    const seconds = n(frames / FPS, 4);
    const svg = [
      `<g class="box" style="${run('turn', frames, seg)}">`,
      `<path d="${bottle}" fill="#1b2230" stroke="${INK}" stroke-opacity=".35"/>`,
      `<g style="animation:side-a ${seconds}s steps(1, end) infinite"><rect x="${n(CX - 23)}" y="58" width="46" height="30" rx="3" fill="${PINK}"/><path d="M${n(CX - 15)} 66h30M${n(CX - 15)} 73h20M${n(CX - 15)} 80h26" stroke="#fff" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round"/></g>`,
      `<g style="animation:side-b ${seconds}s steps(1, end) infinite"><rect x="${n(CX - 23)}" y="58" width="46" height="30" rx="3" fill="${CYAN}"/><circle cx="${n(CX - 9)}" cy="73" r="5" fill="#0b0a14"/><circle cx="${n(CX + 7)}" cy="73" r="5" fill="#0b0a14" opacity=".6"/></g>`,
      `<rect x="${n(CX - 21)}" y="30" width="5" height="70" rx="2.5" fill="#fff" opacity=".14"/>`,
      `</g>`,
    ].join('');
    return { css, svg };
  },
  // 007 rings rushing towards the viewer
  () => {
    const css = `@keyframes tunnel { 0% { transform: scale(.05) rotate(0); opacity: 0; } 25% { transform: scale(.46) rotate(10deg); opacity: 1; } 50% { transform: scale(.88) rotate(20deg); opacity: .66; } 75% { transform: scale(1.29) rotate(30deg); opacity: .33; } 100% { transform: scale(1.7) rotate(40deg); opacity: 0; } }`;
    let svg = `<circle cx="${n(CX)}" cy="${CY}" r="4" fill="${PINK}"/>`;
    for (let i = 0; i < 6; i += 1) {
      svg += `<circle class="box" cx="${n(CX)}" cy="${CY}" r="46" stroke="${i % 2 ? CYAN : VIOLET}" stroke-width="3" stroke-dasharray="7 9" style="${run('tunnel', 72, 4, i * 12)}"/>`;
    }
    return { css, svg };
  },
  // 008 a slit opening into a full frame
  () => {
    const seg = 12;
    // Open over the first 40 %, hold, close over the last 30 %.
    const open = (u) => (u < 0.4 ? ease(u / 0.4) : u < 0.7 ? 1 : 1 - ease(clamp01((u - 0.7) / 0.3)));
    const css = sampled('curtain', seg, (u) => `scaleY(${n(1 - open(u), 3)})`);
    const photo = [
      `<rect x="${n(CX - 80)}" y="14" width="160" height="96" rx="6" fill="url(#dusk)"/>`,
      `<circle cx="${n(CX + 34)}" cy="48" r="13" fill="${AMBER}"/>`,
      `<path d="M${n(CX - 80)} 96L${n(CX - 40)} 62L${n(CX - 10)} 84L${n(CX + 22)} 58L${n(CX + 80)} 98V110H${n(CX - 80)}Z" fill="#120d26"/>`,
    ].join('');
    const curtains = [
      `<rect class="top" x="${n(CX - 81)}" y="13" width="162" height="47" fill="${TILE_BG}" style="${run('curtain', 84, seg)}"/>`,
      `<rect class="bottom" x="${n(CX - 81)}" y="64" width="162" height="47" fill="${TILE_BG}" style="${run('curtain', 84, seg)}"/>`,
    ].join('');
    return { css, svg: `${photo}${curtains}<rect x="${n(CX - 80)}" y="14" width="160" height="96" rx="6" stroke="${MUTED}" stroke-opacity=".3" stroke-dasharray="3 4"/>` };
  },
  // 009 colour cards riding a ring
  () => {
    const frames = 240;
    const seg = 24;
    const css = [sampled('rx', seg, (u) => `translateX(${px(74 * Math.cos(TAU * u))})`), sampled('ry', seg, (u) => `translateY(${px(24 * Math.sin(TAU * u))})`)].join('\n');
    let svg = `<ellipse cx="${n(CX)}" cy="${CY}" rx="74" ry="24" stroke="${INK}" stroke-opacity=".12"/>`;
    PALETTE.forEach((color, i) => {
      svg += `<g style="${run('rx', frames, seg, i * 24)}"><g style="${run('ry', frames, seg, i * 24)}"><rect x="${n(CX - 8)}" y="${CY - 12}" width="16" height="24" rx="3" fill="${color}"/></g></g>`;
    });
    return { css, svg };
  },
  // 010 four cursors carrying tiles into place
  () => {
    const frames = 120;
    const seg = 24;
    const corners = [
      [-90, -60],
      [90, -60],
      [-90, 60],
      [90, 60],
    ];
    let css = '';
    corners.forEach(([x, y], i) => {
      const arrive = [0.12 + i * 0.04, 0.4 + i * 0.04];
      let out = `@keyframes agent${i} {`;
      for (let s = 0; s <= seg; s += 1) {
        const u = s / seg;
        let k;
        let o = 1;
        if (u < arrive[0]) {
          k = 0;
          o = u / arrive[0];
        } else if (u < arrive[1]) k = ease((u - arrive[0]) / (arrive[1] - arrive[0]));
        else if (u < 0.78) k = 1;
        else {
          k = 1 + ease(clamp01((u - 0.78) / 0.18));
          o = 1 - clamp01((u - 0.78) / 0.18);
        }
        const tx = k <= 1 ? x * (1 - k) : -x * (k - 1);
        const ty = k <= 1 ? y * (1 - k) : -y * (k - 1);
        out += ` ${n(u * 100, 4)}% { transform: translate(${px(tx)}, ${px(ty)}); opacity: ${n(o, 3)}; }`;
      }
      css += `${out} }\n`;
    });
    const slots = [
      [CX - 38, CY - 28, CYAN],
      [CX + 2, CY - 28, PINK],
      [CX - 38, CY + 2, VIOLET],
      [CX + 2, CY + 2, MINT],
    ];
    const svg = slots
      .map(
        ([x, y, color], i) =>
          `<g style="${run(`agent${i}`, frames, seg)}"><rect x="${n(x)}" y="${n(y)}" width="36" height="26" rx="4" fill="${color}" opacity=".85"/><path d="M${n(x + 30)} ${n(y + 20)}l0 13l3.6-3.4l2.6 5.6l2.4-1.1l-2.6-5.5l5-.4Z" fill="#fff" stroke="#0b0a14" stroke-width=".9" stroke-linejoin="round"/></g>`,
      )
      .join('');
    return { css, svg };
  },
];

const BASE_STYLE = `
.box { transform-box: fill-box; transform-origin: center; }
.foot { transform-box: fill-box; transform-origin: 50% 100%; }
.top { transform-box: fill-box; transform-origin: 50% 0; }
.bottom { transform-box: fill-box; transform-origin: 50% 100%; }
.tile { animation: tile 10s steps(1, end) infinite; }
@keyframes tile { 0% { opacity: .22; } ${n(100 / 24, 4)}% { opacity: .9; } 12.5% { opacity: .22; } }
.blink { animation: blink 1s steps(1, end) infinite; }
@keyframes blink { 50% { opacity: 0; } }`;

export function lab() {
  const tiles = [];
  const css = [];
  const defs = [
    `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0a18"/><stop offset="1" stop-color="#130a22"/></linearGradient>`,
    `<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b1452"/><stop offset=".6" stop-color="#ff3b7f"/><stop offset="1" stop-color="#f5b342"/></linearGradient>`,
    `<linearGradient id="rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${PINK}"/><stop offset=".55" stop-color="${VIOLET}"/><stop offset="1" stop-color="${CYAN}"/></linearGradient>`,
  ];
  EXPERIMENTS.forEach(([num, name, tech], i) => {
    const col = i % COLS;
    const row = Math.floor(i / COLS);
    const x = PAD + col * (TILE_W + GAP);
    const y = TOP + row * (TILE_H + GAP);
    const clip = `p${i}`;
    defs.push(`<clipPath id="${clip}"><rect width="${n(TILE_W)}" height="${PREVIEW_H}" rx="12"/></clipPath>`);
    if (i === 4) {
      // One gradient across the whole genie card, in tile space, so its strips line up.
      defs.push(
        `<linearGradient id="genie" x1="${n(CX - 70)}" y1="22" x2="${n(CX + 6)}" y2="102" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${PINK}"/><stop offset="1" stop-color="${VIOLET}"/></linearGradient>`,
      );
    }
    const sketch = SKETCHES[i]();
    css.push(sketch.css);
    const caption = [
      plain(num, { x: 2, y: PREVIEW_H + 26, size: 13, fill: PINK, family: MONO, weight: 700, spacing: 1.3 }),
      plain(name, { x: 2, y: PREVIEW_H + 50, size: 17, fill: INK, family: SANS, weight: 700 }),
      plain(tech, { x: 2, y: PREVIEW_H + 70, size: 11.5, fill: MUTED, family: MONO }),
    ].join('');
    tiles.push(
      [
        `<g transform="translate(${n(x)} ${y})">`,
        `<rect width="${n(TILE_W)}" height="${PREVIEW_H}" rx="12" fill="${TILE_BG}"/>`,
        `<g clip-path="url(#${clip})">${sketch.svg}</g>`,
        `<rect class="tile" x=".75" y=".75" width="${n(TILE_W - 1.5)}" height="${PREVIEW_H - 1.5}" rx="11.25" stroke="url(#rim)" stroke-width="1.5" style="animation-delay:${i - 10}s"/>`,
        `<rect x=".5" y=".5" width="${n(TILE_W - 1)}" height="${PREVIEW_H - 1}" rx="11.5" stroke="#fff" stroke-opacity=".08"/>`,
        caption,
        `</g>`,
      ].join(''),
    );
  });

  const kanji = textPath(jpHeavy, '実験室', { x: PAD, y: 56, size: 30, tracking: 0.04 });
  const label = textPath(monoBold, 'LAB', { x: kanji.x + kanji.width + 18, y: 52, size: 16, tracking: 0.22 });
  const leadText = '10 experiments · one web technique per page';
  const leadX = label.x + label.width + 18;
  const leadEnd = leadX + leadText.length * 14 * 0.6;
  const ax = W - PAD - 4;
  const link = textPath(monoBold, 'ainc.dev/lab', { x: ax - 16, y: 52, size: 15, anchor: 'end', tracking: 0.02 });
  const header = [
    `<path d="${kanji.d}" stroke="${PINK}" stroke-width="7" stroke-linejoin="round" opacity=".2"/>`,
    `<path d="${kanji.d}" fill="#ffe8f2"/>`,
    `<path d="${label.d}" fill="${CYAN}"/>`,
    plain(leadText, { x: leadX, y: 52, size: 14, fill: MUTED, family: MONO }),
    `<path d="${link.d}" fill="${CYAN}"/>`,
    `<path d="M${ax - 9} 54L${ax} 45M${ax - 6.5} 45H${ax}V51.5" stroke="${CYAN}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<rect class="blink" x="${n(leadEnd + 6)}" y="40" width="8" height="15" rx="1" fill="${CYAN}"/>`,
  ].join('');

  const body = [
    `<rect width="${W}" height="${H}" rx="22" fill="url(#bg)"/>`,
    `<rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="21.25" stroke="url(#rim)" stroke-width="1.5" opacity=".55"/>`,
    header,
    tiles.join('\n'),
  ].join('\n');

  return document({
    width: W,
    height: H,
    title: 'Lab: ten experiments on ainc.dev/lab',
    desc: `Ten small looping sketches, one per experiment: ${EXPERIMENTS.map(([num, name]) => `${num} ${name}`).join(', ')}.`,
    style: `${BASE_STYLE}\n${css.join('\n')}\n${REDUCED_MOTION}`,
    defs: defs.join(''),
    body,
  });
}
