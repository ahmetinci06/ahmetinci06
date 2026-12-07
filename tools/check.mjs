// Static checks for the profile: run after `npm run build`. Exits 1 on any failure.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(repo, 'assets');
const readme = readFileSync(join(repo, 'README.md'), 'utf8');
const failures = [];
const fail = (msg) => failures.push(msg);

const BUDGET_KB = { 'hero.svg': 200 };
const DEFAULT_BUDGET_KB = 80;

const files = readdirSync(assets).filter((f) => f.endsWith('.svg'));
for (const file of files) {
  const svg = readFileSync(join(assets, file), 'utf8');
  const kb = statSync(join(assets, file)).size / 1024;
  const budget = BUDGET_KB[file] ?? DEFAULT_BUDGET_KB;
  if (kb > budget) fail(`${file}: ${kb.toFixed(1)} KB is over its ${budget} KB budget`);
  if (!svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')) fail(`${file}: does not start with an <svg> root`);
  if (!/<title id="title">[^<]+<\/title>/.test(svg)) fail(`${file}: no <title>`);
  if (/<script|<foreignObject|<image|@import|javascript:/i.test(svg)) fail(`${file}: has script, foreignObject, image or import`);
  if (/<(?:animate|animateMotion|animateTransform|set)\b/i.test(svg)) fail(`${file}: uses SMIL, which redraws every frame`);
  // Nothing may load from elsewhere: every reference must be a fragment (#id) in this file.
  // Attribute syntax allows spaces around "=" and either quote, so the patterns do too.
  const urls = [...svg.matchAll(/\bhref\s*=\s*(["'])(.*?)\1|url\(\s*(["']?)(.*?)\3\s*\)/gi)].map((m) => m[2] ?? m[4]);
  for (const url of urls) if (!url.startsWith('#')) fail(`${file}: external reference ${url}`);
  const idList = [...svg.matchAll(/\sid\s*=\s*(["'])(.*?)\1/g)].map((m) => m[2]);
  const ids = new Set(idList);
  for (const url of urls) if (url.startsWith('#') && !ids.has(url.slice(1))) fail(`${file}: ${url} points to no element`);
  if (idList.length !== ids.size) fail(`${file}: duplicate ids`);
  // Motion stays on the 24 fps grid: every animation must step, never interpolate per display frame.
  for (const [, value] of svg.matchAll(/\banimation\s*:\s*([^;}"]+)/gi)) {
    if (!/^none\b/.test(value.trim()) && !/steps\(/.test(value)) fail(`${file}: animation without steps(): ${value.trim()}`);
  }
  for (const [, value] of svg.matchAll(/animation-timing-function\s*:\s*([^;}"]+)/gi)) {
    if (!value.trim().startsWith('steps(')) fail(`${file}: animation-timing-function is not steps(): ${value.trim()}`);
  }
  if (/\btransition\s*:/i.test(svg)) fail(`${file}: has a transition`);
  // Every element that opens must close (a cheap well-formedness check; the browser check is the real one).
  const opens = [...svg.matchAll(/<([a-zA-Z]+)(?:\s[^>]*?)?(?<!\/)>/g)].map((m) => m[1]);
  const closes = [...svg.matchAll(/<\/([a-zA-Z]+)>/g)].map((m) => m[1]);
  if (opens.length !== closes.length) fail(`${file}: ${opens.length} open tags, ${closes.length} close tags`);
  if (!/prefers-reduced-motion/.test(svg) && /animation|<animate/.test(svg)) fail(`${file}: animates without a reduced-motion rule`);
}

// README and assets must match both ways.
const used = new Set([...readme.matchAll(/src="assets\/([^"]+)"/g)].map((m) => m[1]));
for (const file of used) if (!files.includes(file)) fail(`README uses assets/${file}, which does not exist`);
for (const file of files) if (!used.has(file)) fail(`assets/${file} is not used by README`);
for (const m of readme.matchAll(/<img [^>]*>/g)) if (!/\salt="[^"]+"/.test(m[0])) fail(`README image without alt: ${m[0].slice(0, 60)}`);

if (failures.length) {
  console.error(failures.map((f) => `✗ ${f}`).join('\n'));
  process.exit(1);
}
console.log(`✓ ${files.length} SVGs and README.md pass`);
