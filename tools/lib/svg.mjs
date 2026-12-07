// Small helpers for writing SVG by hand.

/** Number with at most `digits` decimals and no trailing zeros. */
export function n(value, digits = 1) {
  const s = value.toFixed(digits);
  return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
}

export function esc(text) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Every generated picture carries this attribute, so a build can tell its own files from hand-made ones. */
export const GENERATED = 'data-generator="tools/build.mjs"';

/** Wraps a document: fixed size, title and description for screen readers. */
export function document({ width, height, title, desc, defs = '', style = '', body }) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc" fill="none" ${GENERATED}>`,
    `<title id="title">${esc(title)}</title>`,
    `<desc id="desc">${esc(desc)}</desc>`,
    style ? `<style>${style.replace(/\s*\n\s*/g, '')}</style>` : '',
    defs ? `<defs>${defs}</defs>` : '',
    body,
    '</svg>',
    '',
  ].join('\n');
}

/** Everything stops for people who ask for less motion. */
export const REDUCED_MOTION = `
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation: none !important; }
  .rm-hide { display: none; }
  .rm-show { display: inline; }
}`;

export const SANS = "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
export const MONO = "'JetBrains Mono', ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, monospace";

/** Plain text in the viewer's own fonts: for small Latin labels where exact metrics do not matter. */
export function label(text, { x, y, size, fill, family = SANS, weight = 400, anchor = 'start', spacing = 0 }) {
  const extra = [anchor !== 'start' ? ` text-anchor="${anchor}"` : '', spacing ? ` letter-spacing="${spacing}"` : ''].join('');
  return `<text x="${n(x)}" y="${n(y)}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}"${extra}>${esc(text)}</text>`;
}
