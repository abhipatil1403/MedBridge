# Bundled fonts

The root layout uses `next/font/local` so production builds do not fetch Google Fonts CSS or font URLs. Existing font families, CSS variables and `display: swap` behavior are retained.

These normal-style Latin variable WOFF2 files come from the Fontsource npm packages, version **5.3.0**:

| Local file | Source package file | Weight range |
| --- | --- | --- |
| `dm-sans-latin-variable.woff2` | `@fontsource-variable/dm-sans/files/dm-sans-latin-standard-normal.woff2` | 100–1000 |
| `inter-latin-variable.woff2` | `@fontsource-variable/inter/files/inter-latin-standard-normal.woff2` | 100–900 |

Both are licensed under SIL Open Font License 1.1. Their unmodified licenses are distributed in `public/licenses/fonts/`. Fontsource package metadata identifies the upstream source as [Google Fonts](https://github.com/google/fonts).

The standalone HTML payment receipt uses an identical copy of DM Sans in `public/fonts/dm-sans-latin-variable.woff2`, so its print view can load the portal's font without the Next.js application stylesheet.
