// Animation timing shared by every picture.
//
// SVG images re-render whenever anything in them changes. Free-running animations
// change every display frame (60 or 120 Hz). Here every animation moves in CSS steps
// on one 24 fps grid: durations, delays and step sizes are whole multiples of 1/24 s,
// so a picture changes at most 24 times a second. SMIL is not used at all, because
// browsers redraw an SVG with a running SMIL animation on every frame.
import { n } from './svg.mjs';

export const FPS = 24;

/** Rounds a time in seconds to the grid (to a multiple of `multiple` frames). */
export const grid = (t, multiple = 1) => Math.max(multiple, Math.round((t * FPS) / multiple) * multiple) / FPS;

/** A steps() timing function with one step per frame, for keyframes split in `segments` equal parts. */
export const steps = (dur, segments = 1) => {
  const count = (dur * FPS) / segments;
  if (Math.abs(count - Math.round(count)) > 1e-6) throw new Error(`${dur}s does not split into ${segments} whole-frame segments`);
  return `steps(${Math.round(count)}, end)`;
};

/** Inline style for one element: duration, delay (on the grid) and stepped timing. */
export const timing = ({ dur, delay = 0, segments = 1, reverse = false }) =>
  [
    `animation-duration:${n(dur, 4)}s`,
    `animation-delay:${delay ? `-${n(delay, 4)}s` : '0s'}`,
    `animation-timing-function:${steps(dur, segments)}`,
    reverse ? 'animation-direction:reverse' : '',
  ]
    .filter(Boolean)
    .join(';');

/** Keyframes that sample a periodic transform at `samples` evenly spaced points. at(u), u in [0, 1]. */
export function sampled(name, samples, at) {
  let out = `@keyframes ${name} {`;
  for (let i = 0; i <= samples; i += 1) out += ` ${n((i * 100) / samples, 4)}% { transform: ${at(i / samples)}; }`;
  return `${out} }`;
}
