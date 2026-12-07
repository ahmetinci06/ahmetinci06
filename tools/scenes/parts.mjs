// Small pieces: section signs, stack chips, link buttons and the footer.
// Each has its own dark background, so it reads the same on GitHub's light and dark themes.
import { textPath } from '../lib/font.mjs';
import { jpHeavy, mono, monoBold, sansBold } from '../lib/fonts.mjs';
import { rng } from '../lib/rand.mjs';
import { sakuraDefs } from '../lib/sakura.mjs';
import { grid, steps, timing } from '../lib/motion.mjs';
import { document, n, REDUCED_MOTION } from '../lib/svg.mjs';

export const PINK = '#ff3b7f';
export const CYAN = '#00e5ff';
export const VIOLET = '#a78bfa';
export const AMBER = '#f5b342';
export const MINT = '#7cf0b4';
const INK = '#e9ebf0';
const BG = '#0b0a14';

/** A neon shop sign: kanji, a slash, the English word. */
export function sign({ kanji, label }) {
  const H = 56;
  const kanjiPath = textPath(jpHeavy, kanji, { x: 52, y: 39, size: 28, tracking: 0.04 });
  const slashX = kanjiPath.x + kanjiPath.width + 12;
  const labelPath = textPath(monoBold, label.toUpperCase(), { x: slashX + 20, y: 34, size: 15, tracking: 0.22 });
  const W = Math.ceil(labelPath.x + labelPath.width + 26);
  const style = `
.tube { animation: tube 7s steps(1, end) infinite; }
@keyframes tube { 0%, 62%, 64.5%, 66%, 100% { opacity: 1; } 63% { opacity: .25; } 65.2% { opacity: .5; } }
${REDUCED_MOTION}`;
  const defs = [
    sakuraDefs(),
    `<path id="k" d="${kanjiPath.d}"/>`,
    `<linearGradient id="edge" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${PINK}"/><stop offset="1" stop-color="${CYAN}"/></linearGradient>`,
  ].join('');
  const body = [
    `<rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="14" fill="${BG}"/>`,
    `<rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="14" stroke="url(#edge)" stroke-width="4" opacity=".55"/>`,
    `<rect x="3.75" y="3.75" width="${W - 7.5}" height="${H - 7.5}" rx="13.25" stroke="url(#edge)" stroke-width="1.5"/>`,
    `<use href="#sk-flower" transform="translate(28 28) scale(.62)"/>`,
    `<g class="tube"><use href="#k" stroke="${PINK}" stroke-width="7" stroke-linejoin="round" opacity=".2"/><use href="#k" stroke="${PINK}" stroke-width="3" stroke-linejoin="round" opacity=".5"/><use href="#k" fill="#ffe8f2"/></g>`,
    `<path d="M${n(slashX + 8)} 18L${n(slashX)} 40" stroke="${VIOLET}" stroke-width="2" stroke-linecap="round"/>`,
    `<path d="${labelPath.d}" fill="${CYAN}"/>`,
  ].join('');
  return document({ width: W, height: H, title: `${kanji} · ${label}`, desc: `Section sign: ${label}.`, style, defs, body });
}

/** A stack chip: a dot in the category colour and the name. */
export function chip({ label, color }) {
  const H = 32;
  const text = textPath(sansBold, label, { x: 30, y: 21, size: 13, tracking: 0.01, digits: 2 });
  const W = Math.ceil(text.x + text.width + 14);
  const style = '';
  const body = [
    `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="15" fill="${BG}" stroke="${color}" stroke-opacity=".75"/>`,
    `<circle cx="17" cy="16" r="7" fill="${color}" opacity=".3"/>`,
    `<circle cx="17" cy="16" r="3.2" fill="${color}"/>`,
    `<path d="${text.d}" fill="${INK}"/>`,
  ].join('');
  return document({ width: W, height: H, title: label, desc: `Stack: ${label}.`, style, body });
}

/** A link button with a north-east arrow. */
export function button({ label, color }) {
  const H = 40;
  const text = textPath(monoBold, label, { x: 20, y: 25.5, size: 15, tracking: 0.02, digits: 2 });
  const ax = text.x + text.width + 10;
  const W = Math.ceil(ax + 10 + 18);
  const style = '';
  const body = [
    `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="18" fill="${BG}"/>`,
    `<rect x="2" y="2" width="${W - 4}" height="${H - 4}" rx="18" stroke="${color}" stroke-width="4" opacity=".45"/>`,
    `<rect x="2.75" y="2.75" width="${W - 5.5}" height="${H - 5.5}" rx="17.25" stroke="${color}" stroke-width="1.5"/>`,
    `<path d="${text.d}" fill="${INK}"/>`,
    `<path d="M${n(ax)} ${H / 2 + 5}L${n(ax + 9)} ${H / 2 - 4}M${n(ax + 2.5)} ${H / 2 - 4}H${n(ax + 9)}V${H / 2 + 2.5}" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`,
  ].join('');
  return document({ width: W, height: H, title: label, desc: `Link: ${label}.`, style, body });
}

/** Footer strip: petals crossing a thin neon line, and a goodbye. */
export function footer() {
  const W = 1200;
  const H = 96;
  const r = rng(77);
  const kana = textPath(jpHeavy, 'またね', { x: 600, y: 54, size: 24, anchor: 'end', tracking: 0.06 });
  const latin = textPath(mono, 'see you in the lab · ainc.dev', { x: 616, y: 52, size: 16, tracking: 0.04 });
  const start = kana.x - 26;
  const end = latin.x + latin.width + 26;
  let petals = '';
  for (let i = 0; i < 14; i += 1) {
    const y = r.range(14, H - 14);
    const dur = grid(r.range(9, 16), 2);
    petals += `<g transform="translate(${W + 20} ${n(y)})"><g class="blow" style="${timing({ dur, delay: grid(r.range(0, dur)), segments: 2 })}"><g class="spin" style="${timing({ dur: grid(r.range(3, 6), 4), segments: 4 })}"><use href="#sk-petal" transform="rotate(${n(r.range(0, 360))}) scale(${n(r.range(0.45, 0.8), 2)})"/></g></g></g>`;
  }
  const style = `
.blow { animation: blow 12s ${steps(12, 2)} infinite; }
@keyframes blow { 0% { transform: translate(0, 0); } 50% { transform: translate(-620px, 10px); } 100% { transform: translate(-1260px, -6px); } }
.spin { transform-box: fill-box; transform-origin: center; animation: spin 5s ${steps(5, 4)} infinite; }
@keyframes spin { 0% { transform: rotate(0) scaleX(1); } 25% { transform: rotate(90deg) scaleX(.25); } 50% { transform: rotate(180deg) scaleX(1); } 75% { transform: rotate(270deg) scaleX(.25); } 100% { transform: rotate(360deg) scaleX(1); } }
.run { animation: run 5s ${steps(5)} infinite; }
@keyframes run { from { transform: translateX(-160px); } to { transform: translateX(${W}px); } }
${REDUCED_MOTION}`;
  const defs = [
    sakuraDefs(),
    `<clipPath id="card"><rect width="${W}" height="${H}" rx="18"/></clipPath>`,
    `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c0a1f"/><stop offset="1" stop-color="#1d0b2b"/></linearGradient>`,
    `<linearGradient id="line-l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${PINK}" stop-opacity="0"/><stop offset="1" stop-color="${PINK}"/></linearGradient>`,
    `<linearGradient id="line-r" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${CYAN}"/><stop offset="1" stop-color="${CYAN}" stop-opacity="0"/></linearGradient>`,
    `<linearGradient id="spark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>`,
    `<linearGradient id="rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${PINK}"/><stop offset=".55" stop-color="${VIOLET}"/><stop offset="1" stop-color="${CYAN}"/></linearGradient>`,
  ].join('');
  const body = [
    `<g clip-path="url(#card)">`,
    `<rect width="${W}" height="${H}" fill="url(#bg)"/>`,
    `<rect x="40" y="${H / 2 - 1}" width="${n(start - 40)}" height="2" fill="url(#line-l)" opacity=".8"/>`,
    `<rect x="${n(end)}" y="${H / 2 - 1}" width="${n(W - 40 - end)}" height="2" fill="url(#line-r)" opacity=".8"/>`,
    `<rect class="run" y="${H / 2 - 1.5}" width="140" height="3" fill="url(#spark)" opacity=".7"/>`,
    `<path d="${kana.d}" stroke="${PINK}" stroke-width="5" stroke-linejoin="round" opacity=".22"/>`,
    `<path d="${kana.d}" fill="#ffe3f0"/>`,
    `<path d="${latin.d}" fill="${CYAN}"/>`,
    petals,
    `</g>`,
    `<rect x=".75" y=".75" width="${W - 1.5}" height="${H - 1.5}" rx="17.25" stroke="url(#rim)" stroke-width="1.5" opacity=".55"/>`,
  ].join('');
  return document({ width: W, height: H, title: 'またね · see you in the lab', desc: 'Petals blow across a thin neon line. Text: またね, see you in the lab, ainc.dev.', style, defs, body });
}
