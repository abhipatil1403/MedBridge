# Bundled fonts

The root layout uses `next/font/local` so production builds do not fetch Google Fonts CSS or font URLs. Plus Jakarta Sans is the display face; Inter is the body and interface face. Both use `display: swap`.

These normal-style Latin variable WOFF2 files come from the Fontsource npm packages, version **5.3.0**:

| Local file | Source package file | Weight range |
| --- | --- | --- |
| `dm-sans-latin-variable.woff2` | `@fontsource-variable/dm-sans/files/dm-sans-latin-standard-normal.woff2` | 100–1000 |
| `inter-latin-variable.woff2` | `@fontsource-variable/inter/files/inter-latin-standard-normal.woff2` | 100–900 |

Plus Jakarta Sans is bundled from **`@fontsource-variable/plus-jakarta-sans` 5.3.1**, file `files/plus-jakarta-sans-latin-wght-normal.woff2`, with weights **200–800**, saved as `plus-jakarta-sans-latin-variable.woff2`.

All three families are licensed under SIL Open Font License 1.1. Their unmodified licenses are distributed in `public/licenses/fonts/`. Fontsource package metadata identifies the upstream source as [Google Fonts](https://github.com/google/fonts).

The existing standalone HTML payment receipt retains DM Sans in `public/fonts/dm-sans-latin-variable.woff2`. Its API renderer is outside this presentation-only update.
