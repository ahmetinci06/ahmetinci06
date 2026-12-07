// Writes every SVG of the profile into ../assets. Run: npm run build
import { mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GENERATED } from './lib/svg.mjs';
import { hero } from './scenes/hero.mjs';
import { lab } from './scenes/lab.mjs';
import { AMBER, button, chip, CYAN, footer, MINT, PINK, sign, VIOLET } from './scenes/parts.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');

export const STACK = [
  ['TypeScript', CYAN],
  ['React Native · Expo', CYAN],
  ['Node.js', MINT],
  ['Firebase', AMBER],
  ['Python', VIOLET],
  ['C · STM32', PINK],
  ['CAN bus', PINK],
  ['Linux servers', MINT],
  ['Claude API', VIOLET],
  ['Multi-agent systems', VIOLET],
];

export const slug = (label) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Everything is drawn in memory first: if a scene throws, assets/ is left as it was.
const outputs = {
  'hero.svg': hero(),
  'lab.svg': lab(),
  'footer.svg': footer(),
  'sign-now.svg': sign({ kanji: '今', label: 'now' }),
  'sign-lab.svg': sign({ kanji: '実験室', label: 'lab' }),
  'sign-stack.svg': sign({ kanji: '技術', label: 'stack' }),
  'sign-contact.svg': sign({ kanji: '連絡', label: 'contact' }),
  'btn-ainc.svg': button({ label: 'ainc.dev', color: PINK }),
  'btn-sylvan.svg': button({ label: 'sylvanai.io', color: CYAN }),
};
for (const [label, color] of STACK) outputs[`stack-${slug(label)}.svg`] = chip({ label, color });
for (const [file, svg] of Object.entries(outputs)) {
  if (!svg.includes(GENERATED)) throw new Error(`${file} lacks the generator marker: build it with document()`);
}

mkdirSync(root, { recursive: true });
let total = 0;
for (const [file, svg] of Object.entries(outputs)) {
  // Write beside the target, then rename: the swap is atomic, so the README never sees half a file.
  const target = join(root, file);
  const temp = `${target}.${process.pid}.tmp`;
  writeFileSync(temp, svg);
  renameSync(temp, target);
  const kb = Buffer.byteLength(svg) / 1024;
  total += kb;
  console.log(`${file.padEnd(34)} ${kb.toFixed(1).padStart(6)} KB`);
}

// A piece that was renamed or dropped leaves its old file behind. Remove those, and only those:
// a file without the generator marker was put there by hand and stays.
for (const file of readdirSync(root)) {
  if (!file.endsWith('.svg') || Object.hasOwn(outputs, file)) continue;
  const path = join(root, file);
  if (readFileSync(path, 'utf8').includes(GENERATED)) {
    rmSync(path);
    console.log(`removed stale ${file}`);
  }
}
console.log(`${String(Object.keys(outputs).length).padStart(2)} files ${''.padEnd(22)} ${total.toFixed(1).padStart(6)} KB`);
