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
  // Nothing may load from elsewhere: every URL must be a fragment (#id) or a namespace.
  const urls = [...svg.matchAll(/(?:href|xlink:href)="([^"]*)"|url\(([^)]*)\)/g)].map((m) => m[1] ?? m[2]);
  for (const url of urls) if (!url.startsWith('#')) fail(`${file}: external reference ${url}`);
  const ids = new Set([...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  for (const url of urls) if (!ids.has(url.slice(1))) fail(`${file}: ${url} points to no element`);
  if ([...svg.matchAll(/\sid="([^"]+)"/g)].length !== ids.size) fail(`${file}: duplicate ids`);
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
