---
name: medigence-com-design-system
description: Apply the medigence.com design system measured by DesignMD — exact colors, typography, spacing, radii, shadows, motion and component recipes. Use when building, styling or reviewing UI that should match medigence.com.
---

# medigence.com design system

Measured from https://medigence.com/ by DesignMD on 2026-11-18. Use these exact values — do not round, approximate or invent new ones. When something is not covered here, extend the closest existing token instead of adding a new color, size or radius.

## Colors

| Token | Value | Use |
|-------|-------|-----|
| `--color-bg-canvas` | `#ffffff` | Canvas — Page background |
| `--color-text-primary` | `#212529` | Primary Text — Primary copy, headings, high-emphasis UI labels |
| `--color-text-secondary` | `#6c757d` | Secondary Text — Supporting copy and descriptions |
| `--color-text-muted` | `#7b859c` | Muted Text — Captions, placeholders, low-emphasis meta |
| `--color-accent` | `#2f7b62` | Brand Accent — Primary interactive color |
| `--color-bg-surface` | `#f0fdfa` | Surface — Elevated container fill |
| `--color-border` | `#dee2e6` | Border — Hairline separators and card outlines |
| `--color-border-strong` | `#0000002d` | Border Strong — Higher-emphasis outlines |
| `--color-gray-deep` | `#000000` | Gray Near-black — Supporting text or icon color |
| `--color-gray-light` | `#f8f9fa` | Gray Light — Supporting text or icon color |
| `--color-gray-dark` | `#363e49` | Gray Dark — Supporting text or icon color |
| `--color-blue-dark` | `#0d6efd` | Blue Dark — Supporting text or icon color |

## Typography

- **Display:** DM Sans — `"DM Sans", sans-serif`
- **Body:** DM Sans — `"DM Sans", sans-serif`
- **Scale:** display 56px/1.2 w900, heading-xl 45px/1.19 w700, heading-lg 39px/1.2 w700, heading 32px/1.2 w700, heading-sm 28px/1.21 w700, subheading 24px/1.49 w700, subheading-2 20px/1.2 w700, subheading-3 16px/1.5 w400, body 14px/1.5 w400, small 12px/1.5 w400

## Shape, space and depth

- **Radius:** xs 4px (input), sm 6px (button, input), md 8px (button, tag), lg 10px (button), xl 16px (card, image), 2xl 32px (card), full 9999px (pills)
- **Spacing:** 4px base unit, 1140px max content width, 48px between sections, 16px card padding
- **Elevation:** sm `rgba(0, 0, 0, 0.075) 0px 2px 4px 0px`; md `rgba(255, 255, 255, 0.15) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.075) 0px 1px 1px 0px`; lg `rgba(0, 0, 0, 0.15) 0px 8px 16px 0px`; xl `rgba(0, 0, 0, 0.075) 0px 1px 2px 0px inset`; 2xl `rgba(0, 0, 0, 0.08) 0px 8px 32px 0px, rgba(0, 0, 0, 0.04) 0px 2px 8px 0px, rgba(255, 255, 255, 0.6) 0px 1px 1p`
- **Motion:** instant 100ms, fast 200ms, base 300ms, moderate 420ms, slow 2800ms; easing `ease-in-out`
- **Breakpoints:** 414px, 540px, 576px, 640px, 736px, 768px

## Component recipes

- **Primary button:** #2f7b62 background, #f8f9fa text, radius 8px, padding 6px 12px, DM Sans 400 16px, border 1px solid rgba(0, 0, 0, 0)
- **Secondary button:** #2f7b62 background, #f8f9fa text, radius 8px, padding 4px 8px, DM Sans 600 14px, border 1px solid rgba(0, 0, 0, 0)
- **Secondary button:** #2f7b62 background, #f8f9fa text, radius 6px, padding 6px 12px, DM Sans 600 11px, border 1px solid rgba(0, 0, 0, 0)
- **Card:** #ffffff background, radius 16px, shadow `rgba(0, 0, 0, 0.15) 0px 8px 16px 0px`
- **Input:** #ffffff background, border 1px solid rgb(206, 212, 218), radius 4px, 31px tall, DM Sans 14px

## Rules

- Do: Use `#ffffff` as the canvas and build every surface from the token table above — never invent intermediate grays
- Do: Use #2f7b62 exclusively for interactive moments (buttons, links, key fills) — it is the energy of the system
- Do: Snap all spacing to the 4px base unit grid
- Do: Use fully-rounded (pill, 9999px) radii for buttons and tags
- Do: Default interactive transitions to 300ms with the extracted easing tokens
- Don't: introduce colors outside the 13-token palette extracted above
- Don't: add springy/bounce motion — the source uses the timing functions listed under Tokens — Motion
- Don't: stack multiple shadows — keep elevation minimal and let whitespace separate content

## Tailwind v4 theme

```css
@import "tailwindcss";

@theme {
  /* Colors → bg-*, text-*, border-* */
  --color-bg-canvas: #ffffff;
  --color-text-primary: #212529;
  --color-text-secondary: #6c757d;
  --color-text-muted: #7b859c;
  --color-accent: #2f7b62;
  --color-bg-surface: #f0fdfa;
  --color-border: #dee2e6;
  --color-border-strong: #0000002d;
  --color-gray-deep: #000000;
  --color-gray-light: #f8f9fa;
  --color-gray-dark: #363e49;
  --color-blue-dark: #0d6efd;
  --color-gray-dark-2: #374151;

  /* Fonts → font-display, font-body, font-mono */
  --font-display: "DM Sans", sans-serif;
  --font-body: "DM Sans", sans-serif;

  /* Type scale → text-display, text-body, … */
  --text-display: 56px;
  --text-display--line-height: 1.2;
  --text-display--font-weight: 900;
  --text-heading-xl: 45px;
  --text-heading-xl--line-height: 1.19;
  --text-heading-xl--font-weight: 700;
  --text-heading-lg: 39px;
  --text-heading-lg--line-height: 1.2;
  --text-heading-lg--font-weight: 700;
  --text-heading: 32px;
  --text-heading--line-height: 1.2;
  --text-heading--font-weight: 700;
  --text-heading-sm: 28px;
  --text-heading-sm--line-height: 1.21;
  --text-heading-sm--font-weight: 700;
  --text-subheading: 24px;
  --text-subheading--line-height: 1.49;
  --text-subheading--font-weight: 700;
  --text-subheading-2: 20px;
  --text-subheading-2--line-height: 1.2;
  --text-subheading-2--font-weight: 700;
  --text-subheading-3: 16px;
  --text-subheading-3--line-height: 1.5;
  --text-body: 14px;
  --text-body--line-height: 1.5;
  --text-small: 12px;
  --text-small--line-height: 1.5;

  /* Radius → rounded-* */
  --radius-xs: 4px;
  --radius-sm: 6px;
  --radius-md: 8px;
  --radius-lg: 10px;
  --radius-xl: 16px;
  --radius-2xl: 32px;
  --radius-full: 9999px;

  /* Shadows → shadow-* */
  --shadow-sm: rgba(0, 0, 0, 0.075) 0px 2px 4px 0px;
  --shadow-md: rgba(255, 255, 255, 0.15) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.075) 0px 1px 1px 0px;
  --shadow-lg: rgba(0, 0, 0, 0.15) 0px 8px 16px 0px;
  --shadow-xl: rgba(0, 0, 0, 0.075) 0px 1px 2px 0px inset;
  --shadow-2xl: rgba(0, 0, 0, 0.08) 0px 8px 32px 0px, rgba(0, 0, 0, 0.04) 0px 2px 8px 0px, rgba(255, 255, 255, 0.6) 0px 1px 1p;

  /* Easing → ease-* */
  --ease-custom-1: ease-in-out;
  --ease-custom-2: ease;
  --ease-custom-3: linear;
  --ease-in-out-standard: cubic-bezier(0.40, 0.00, 0.20, 1.00);

  /* Breakpoints → sm:, md:, lg:, … (measured from the source) */
  --breakpoint-sm: 414px;
  --breakpoint-md: 540px;
  --breakpoint-lg: 576px;
  --breakpoint-xl: 640px;
  --breakpoint-2xl: 736px;
}

/* Durations have no Tailwind namespace — use as duration-(--duration-base) */
:root {
  --duration-instant: 100ms;
  --duration-fast: 200ms;
  --duration-base: 300ms;
  --duration-moderate: 420ms;
  --duration-slow: 2800ms;
}
```

## Full specification

The complete measured spec — state matrix, page blueprint, responsive behaviour, real copy and starter components — is in [design.md](design.md) in this folder. Read it before building a full page.
