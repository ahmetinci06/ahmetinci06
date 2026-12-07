// Writes every SVG of the profile into ../assets. Run: npm run build
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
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

// Start clean so a renamed piece leaves no stale file behind.
rmSync(root, { recursive: true, force: true });
mkdirSync(root, { recursive: true });
let total = 0;
for (const [file, svg] of Object.entries(outputs)) {
  writeFileSync(join(root, file), svg);
  const kb = Buffer.byteLength(svg) / 1024;
  total += kb;
  console.log(`${file.padEnd(34)} ${kb.toFixed(1).padStart(6)} KB`);
}
console.log(`${String(readdirSync(root).length).padStart(2)} files ${''.padEnd(22)} ${total.toFixed(1).padStart(6)} KB`);
