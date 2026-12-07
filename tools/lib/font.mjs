// Turns text into SVG path data, so the SVGs need no fonts at view time.
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import opentype from 'opentype.js';

const require = createRequire(import.meta.url);

function packageFiles(pkg) {
  return join(dirname(require.resolve(`${pkg}/package.json`)), 'files');
}

function load(path) {
  const buffer = readFileSync(path);
  return opentype.parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength));
}

const cache = new Map();

/** One font file of a Fontsource package, e.g. ('@fontsource/inter', 'inter-latin-600-normal.woff'). */
export function fontFile(pkg, file) {
  const key = `${pkg}/${file}`;
  if (!cache.has(key)) cache.set(key, load(join(packageFiles(pkg), file)));
  return cache.get(key);
}

/**
 * A font split into unicode-range subsets (M PLUS Rounded 1c ships ~120 of them).
 * Returns a lookup that finds the subset holding each character.
 */
export function subsetFamily(pkg, prefix, weight) {
  const dir = packageFiles(pkg);
  const files = readdirSync(dir)
    .filter((f) => f.startsWith(prefix) && f.endsWith(`-${weight}-normal.woff`))
    .sort();
  const fonts = [];
  return (char) => {
    const code = char.codePointAt(0);
    for (const font of fonts) if (font.charToGlyphIndex(char) > 0) return font;
    for (const file of files) {
      const key = `${pkg}/${file}`;
      if (cache.has(key)) continue;
      const font = load(join(dir, file));
      cache.set(key, font);
      fonts.push(font);
      if (font.charToGlyphIndex(char) > 0) return font;
    }
    throw new Error(`No ${prefix} ${weight} subset holds U+${code.toString(16).toUpperCase()} (${char})`);
  };
}

const round = (n) => Math.round(n * 100) / 100;

/**
 * Drops points that add nothing: quadratic segments whose control point sits on the
 * chord become lines, and runs of collinear lines merge. Variable-font instances
 * (Tilt Neon) carry many such points; fewer points draw faster.
 */
function simplify(commands, eps = 0.05) {
  const out = [];
  let cx = 0;
  let cy = 0;
  let sx = 0;
  let sy = 0;
  const offLine = (ax, ay, bx, by, px, py) => {
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    if (len < 1e-9) return Math.hypot(px - ax, py - ay);
    return Math.abs(dx * (py - ay) - dy * (px - ax)) / len;
  };
  // True when p sits on the segment a→b itself (within eps), not just on its line: a control
  // point past either end would make the curve overshoot, so that curve is not a straight line.
  const onSegment = (ax, ay, bx, by, px, py) => {
    if (offLine(ax, ay, bx, by, px, py) >= eps) return false;
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy);
    if (len < 1e-9) return true;
    const along = ((px - ax) * dx + (py - ay) * dy) / len;
    return along >= -eps && along <= len + eps;
  };
  for (const c of commands) {
    if (c.type === 'M') {
      out.push({ ...c });
      cx = sx = c.x;
      cy = sy = c.y;
      continue;
    }
    if (c.type === 'Z') {
      out.push({ type: 'Z' });
      cx = sx;
      cy = sy;
      continue;
    }
    let cmd = { ...c };
    if (c.type === 'Q' && onSegment(cx, cy, c.x, c.y, c.x1, c.y1)) cmd = { type: 'L', x: c.x, y: c.y };
    if (c.type === 'C' && onSegment(cx, cy, c.x, c.y, c.x1, c.y1) && onSegment(cx, cy, c.x, c.y, c.x2, c.y2)) cmd = { type: 'L', x: c.x, y: c.y };
    const prev = out.at(-1);
    if (cmd.type === 'L' && prev && prev.type === 'L') {
      // Start of prev segment: the point before it.
      const before = out.at(-2);
      const bx = before && before.type !== 'Z' ? before.x : sx;
      const by = before && before.type !== 'Z' ? before.y : sy;
      if (onSegment(bx, by, cmd.x, cmd.y, prev.x, prev.y)) {
        prev.x = cmd.x;
        prev.y = cmd.y;
        cx = cmd.x;
        cy = cmd.y;
        continue;
      }
    }
    out.push(cmd);
    cx = cmd.x;
    cy = cmd.y;
  }
  return out;
}

function toData(commands, digits) {
  const f = (v) => {
    const s = v.toFixed(digits);
    return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
  };
  let d = '';
  for (const c of commands) {
    if (c.type === 'M' || c.type === 'L') d += `${c.type}${f(c.x)} ${f(c.y)}`;
    else if (c.type === 'Q') d += `Q${f(c.x1)} ${f(c.y1)} ${f(c.x)} ${f(c.y)}`;
    else if (c.type === 'C') d += `C${f(c.x1)} ${f(c.y1)} ${f(c.x2)} ${f(c.y2)} ${f(c.x)} ${f(c.y)}`;
    else d += 'Z';
  }
  return d;
}


/** Closes every contour, so stroked glows have no gaps. */
function closed(d) {
  if (!d) return d;
  const out = d.replace(/([^Z])(?=M)/g, '$1Z');
  return out.endsWith('Z') ? out : `${out}Z`;
}

/**
 * Lays out one line of text and returns its outline as path data.
 * font: an opentype Font, or a function char => Font (for subset families).
 * anchor: 'start' | 'middle' | 'end'. tracking: extra space between letters, in em.
 */
export function textPath(font, text, { x = 0, y = 0, size = 16, anchor = 'start', tracking = 0, digits = size >= 18 ? 1 : 2 } = {}) {
  const pick = typeof font === 'function' ? font : () => font;
  const chars = [...text];
  const placed = [];
  let pen = 0;
  for (let i = 0; i < chars.length; i += 1) {
    const f = pick(chars[i]);
    const glyph = f.charToGlyph(chars[i]);
    const scale = size / f.unitsPerEm;
    placed.push({ f, glyph, at: pen, scale });
    pen += glyph.advanceWidth * scale;
    const next = chars[i + 1];
    if (next !== undefined) {
      const nf = pick(next);
      if (nf === f) pen += f.getKerningValue(glyph, f.charToGlyph(next)) * scale;
      pen += tracking * size;
    }
  }
  const width = pen;
  const start = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x;
  const glyphs = placed.map((p, i) => {
    const empty = !p.glyph.path || p.glyph.path.commands.length === 0;
    const gx = start + p.at;
    return {
      char: chars[i],
      x: round(gx),
      width: round(p.glyph.advanceWidth * p.scale),
      d: empty ? '' : closed(toData(simplify(p.glyph.getPath(round(gx), y, size).commands), digits)),
    };
  });
  return { d: glyphs.map((g) => g.d).join(''), glyphs, width: round(width), x: round(start) };
}

/** Advance width of one character, for monospaced layout. */
export function advance(font, char, size) {
  const f = typeof font === 'function' ? font(char) : font;
  return (f.charToGlyph(char).advanceWidth * size) / f.unitsPerEm;
}
