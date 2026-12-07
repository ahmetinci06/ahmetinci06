// The fonts the outlines are drawn from (all SIL Open Font License 1.1).
import { fontFile, subsetFamily } from './font.mjs';

export const neon = fontFile('@fontsource/tilt-neon', 'tilt-neon-latin-400-normal.woff');
export const mono = fontFile('@fontsource/jetbrains-mono', 'jetbrains-mono-latin-500-normal.woff');
export const monoBold = fontFile('@fontsource/jetbrains-mono', 'jetbrains-mono-latin-700-normal.woff');
export const sans = fontFile('@fontsource/inter', 'inter-latin-500-normal.woff');
export const sansBold = fontFile('@fontsource/inter', 'inter-latin-700-normal.woff');
/** Japanese, rounded strokes that read like neon tubes. */
export const jp = subsetFamily('@fontsource/m-plus-rounded-1c', 'm-plus-rounded-1c-', 700);
export const jpHeavy = subsetFamily('@fontsource/m-plus-rounded-1c', 'm-plus-rounded-1c-', 800);
