# Profile pictures

Every picture in `../assets/` is drawn by these scripts. Edit the scene, then:

```sh
cd tools
npm ci
npm run build   # rewrites ../assets/
npm run check   # static checks on every SVG and on ../README.md
```

- `scenes/hero.mjs`: the night city banner (sakura, moon, neon name, typed lines).
- `scenes/lab.mjs`: the ten lab tiles, one small loop per ainc.dev experiment.
- `scenes/parts.mjs`: section signs, buttons, stack chips, footer.
- `lib/`: text to outlines, sakura shapes, the 24 fps animation grid, SVG helpers.

The build only touches its own files: every generated SVG carries `data-generator="tools/build.mjs"`, each file is written to a temporary name and renamed into place, and a stale file is removed only if it carries that marker. Anything else you put in `assets/` stays.

Rules the checks enforce or the scenes follow:

- GitHub serves these files with a strict CSP and no fonts, so headline text is drawn as outlines; small captions use system fonts.
- No `<script>`, no external references, no SMIL, no transitions. Every animation uses CSS `steps()` on one 24 fps grid, which keeps redraws cheap.
- Every animated file has a `prefers-reduced-motion` rule and still reads when frozen.
- Size budgets per file are in `check.mjs`.

Fonts (all SIL Open Font License 1.1, via Fontsource): Tilt Neon, M PLUS Rounded 1c, JetBrains Mono, Inter. Only outlines of the glyphs used end up in the SVGs.
