# Your Trusted Partner for Medical Tourism & International Healthcare | MediGence — Style Reference
> Extracted 2026-11-18 from https://medigence.com/

**Theme:** light

Your Trusted Partner for Medical Tourism & International Healthcare | MediGence (medigence.com) reads as a light, layered interface built on a DM Sans/Inter type pairing. Structurally it relies on fully-rounded pill shapes as its signature geometry, and soft shadows lift key surfaces off the canvas — while brand accent (#2f7b62) carries the interactive energy. Motion is slow and cinematic, averaging 452ms on interactive transitions. Typography runs from 12px up to 56px across 10 steps, and the spacing system sits on a 4-unit base with 16px container padding.

## Contents

- [At a Glance](#at-a-glance)
- [Tokens — Colors](#tokens-colors)
- [Tokens — Typography](#tokens-typography)
- [Iconography](#iconography)
- [Tokens — Spacing & Shapes](#tokens-spacing-shapes)
- [Effects & Treatments](#effects-treatments)
- [Tokens — Motion](#tokens-motion)
- [Design Token System](#design-token-system)
- [Scroll & Reveal Motion](#scroll-reveal-motion)
- [Micro-interactions](#micro-interactions)
- [Component State Matrix](#component-state-matrix)
- [Overlays & Portals](#overlays-portals)
- [Components](#components)
- [Component Census](#component-census)
- [Component API Sketch](#component-api-sketch)
- [Starter Components](#starter-components)
- [Do's and Don'ts](#dos-and-donts)
- [Surfaces](#surfaces)
- [Elevation](#elevation)
- [Imagery](#imagery)
- [Assets & Media](#assets-media)
- [Layout](#layout)
- [Page Blueprint](#page-blueprint)
- [Grid & Composition](#grid-composition)
- [Landing Page Anatomy](#landing-page-anatomy)
- [Signature Devices](#signature-devices)
- [Content & Copy](#content-copy)
- [Accessibility Profile](#accessibility-profile)
- [Responsive](#responsive)
- [Responsive Behaviour](#responsive-behaviour)
- [Agent Prompt Guide](#agent-prompt-guide)
- [Quick Start](#quick-start)
- [Rebuild Checklist](#rebuild-checklist)
- [Extraction Coverage](#extraction-coverage)
- [Known Gaps](#known-gaps)

## At a Glance

The decisions that define this design. Everything below expands on these.

| Aspect | Value |
|--------|-------|
| Theme | light, compact density |
| Core colors | canvas `#ffffff`, surface `#f0fdfa`, text `#212529` (15.4:1), accent `#2f7b62` |
| Display type | DM Sans 900, 56px / 1.2 |
| Body type | DM Sans 400, 14px / 1.5 |
| Corner radius | 4px inputs, 6px buttons, 8px buttons, 10px buttons, pills (9999px) |
| Spacing | 4px base unit, 1140px container, 48px between sections, 16px card padding |
| Elevation | 5 shadow tiers, most used `rgba(0, 0, 0, 0.075) 0px 2px 4px 0px` |
| Motion | 300ms default with `ease-in-out`, honours reduced motion |
| Breakpoints | 414px, 540px, 576px, 640px, 736px, 768px |
| Page flow | Content section → Content section → Content section → Content section → Testimonials → Content section → Logo wall / social proof → Content section → Content section |
| Built with | Tailwind CSS, Bootstrap |

## Tokens — Colors

| Name | Value | Token | Role |
|------|-------|-------|------|
| Canvas | `#ffffff` | `--color-bg-canvas` | Page background — the base layer every other surface floats on · 12.76% of usage |
| Primary Text | `#212529` | `--color-text-primary` | Primary copy, headings, high-emphasis UI labels — 15.4:1 against canvas · 18.9% of usage |
| Secondary Text | `#6c757d` | `--color-text-secondary` | Supporting copy and descriptions — 4.7:1 against canvas · 21.23% of usage |
| Muted Text | `#7b859c` | `--color-text-muted` | Captions, placeholders, low-emphasis meta — 3.7:1 against canvas · 0.85% of usage |
| Brand Accent | `#2f7b62` | `--color-accent` | Primary interactive color — buttons, links, key fills carry the brand energy · 9.73% of usage |
| Surface | `#f0fdfa` | `--color-bg-surface` | Elevated container fill — cards, nav bars, panels sitting on the canvas · 1.69% of usage |
| Border | `#dee2e6` | `--color-border` | Hairline separators and card outlines · 1.83% of usage |
| Border Strong | `#0000002d` | `--color-border-strong` | Higher-emphasis outlines · 0.85% of usage |
| Gray Near-black | `#000000` | `--color-gray-deep` | Supporting text or icon color · 17.42% of usage |
| Gray Light | `#f8f9fa` | `--color-gray-light` | Supporting text or icon color · 5.5% of usage |
| Gray Dark | `#363e49` | `--color-gray-dark` | Supporting text or icon color · 4.37% of usage |
| Blue Dark | `#0d6efd` | `--color-blue-dark` | Supporting text or icon color · 3.53% of usage |
| Gray Dark 2 | `#374151` | `--color-gray-dark-2` | Supporting text or icon color · 0.78% of usage |

**Gradients in use:**
- `linear-gradient(rgba(0, 0, 0, 0.1) 0%, rgba(0, 0, 0, 0.5) 100%)` (19 uses)
- `linear-gradient(rgb(230, 244, 241) 0%, rgb(244, 251, 250) 100%)` (2 uses)
- `linear-gradient(145deg, rgb(47, 123, 91) 0%, rgb(61, 153, 112) 100%)` (1 uses)

## Tokens — Typography

### DM Sans — display+body family
- **Weights:** 400, 500, 600, 700, 900
- **Sizes:** 56px, 45px, 39px, 31.5px, 27.5px, 24px, 20px, 16px
- **Role:** Workhorse family — used for both display headlines and body/UI text across weights 400/500/600/700/900.

### Inter — supporting family
- **Weights:** 400, 450, 600
- **Sizes:** 20px, 16px, 15px, 14px, 12px
- **Role:** Supporting family for accents and specialized text.

### Type Scale

| Role | Size | Line Height | Letter Spacing | Weight | Family |
|------|------|-------------|----------------|--------|--------|
| display | 56px | 1.2 | — | 900 | DM Sans |
| heading-xl | 45px | 1.19 | — | 700 | DM Sans |
| heading-lg | 39px | 1.2 | — | 700 | DM Sans |
| heading | 32px | 1.2 | — | 700 | DM Sans |
| heading-sm | 28px | 1.21 | — | 700 | DM Sans |
| subheading | 24px | 1.49 | — | 700 | DM Sans |
| subheading-2 | 20px | 1.2 | — | 700 | DM Sans |
| subheading-3 | 16px | 1.5 | — | 400 | DM Sans |
| body | 14px | 1.5 | — | 400 | DM Sans |
| small | 12px | 1.5 | — | 400 | DM Sans |

## Iconography

- **Style:** outline, 2px strokes, round caps
- **Size scale:** 16 / 18 / 22px (4 icons measured)
- **Delivery:** icon font (fas fa-user-circle)
- **Illustration:** 1 larger vector graphics present (spot/ambient illustration is part of the language)

## Tokens — Spacing & Shapes

**Density:** compact

### Border Radius

| Context | Value | Usage |
|---------|-------|-------|
| card | 16px | 93 elements |
| button | 8px | 51 elements |
| other | 16px | 43 elements |
| image | pill (fully rounded, 9999px) | 27 elements |
| tag | 8px | 26 elements |
| input | 6px | 10 elements |

### Shadows

| Name | Value | Token |
|------|-------|-------|
| sm | `rgba(0, 0, 0, 0.075) 0px 2px 4px 0px` | `--shadow-sm` |
| md | `rgba(255, 255, 255, 0.15) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.075) 0px 1px 1px 0px` | `--shadow-md` |
| lg | `rgba(0, 0, 0, 0.15) 0px 8px 16px 0px` | `--shadow-lg` |
| xl | `rgba(0, 0, 0, 0.075) 0px 1px 2px 0px inset` | `--shadow-xl` |
| 2xl | `rgba(0, 0, 0, 0.08) 0px 8px 32px 0px, rgba(0, 0, 0, 0.04) 0px 2px 8px 0px, rgba(255, 255, 255, 0.6) 0px 1px 1p` | `--shadow-2xl` |

### Layout

- **Page max-width:** 1140px
- **Section gap:** 48px
- **Card padding:** 16px
- **Element gap:** 8px
- **Spacing base unit:** 4px

## Effects & Treatments

- **Glassmorphism:** `backdrop-filter: blur(24px) saturate(1.8)` (1 surfaces) — frosted translucent panels
- **Gradients:** linear ×24, radial ×1
- **Blend modes:** background-normal, normal, normal ×1 (duotone/tinting treatment)

## Tokens — Motion

### Duration scale

| Token | Value | Use |
|-------|-------|-----|
| `--duration-instant` | 100ms | press feedback, micro state changes (1 observed) |
| `--duration-fast` | 200ms | hover/color transitions (9 observed) |
| `--duration-base` | 300ms | default UI transitions (1 observed) |
| `--duration-moderate` | 420ms | panels, accordions, toasts (2 observed) |
| `--duration-slow` | 2800ms | hero reveals, page-level (6 observed) |

### Easing

| Token | Value | Character |
|-------|-------|-----------|
| `--ease-custom-1` | `ease-in-out` | used 83× |
| `--ease-custom-2` | `ease` | used 25× |
| `--ease-custom-3` | `linear` | used 4× |
| `--ease-in-out-standard` | `cubic-bezier(0.40, 0.00, 0.20, 1.00)` | used 1× |

### Animation recipes (paste-ready)

```css
/* blinker — trigger: on load; 1000ms linear, infinite */
@keyframes blinker {
  from { opacity: 1; }
  50% { opacity: 0; }
  to { opacity: 1; }
}
/* transition: transform — trigger: state change; 2800ms ease-in-out; target: span.mg-sw-ph-marquee-text */
/* animation: mg-glow-spin — trigger: on load; 2800ms linear; target: div.mg-sw-bar */
/* hospital-marquee-scroll — trigger: on load; 30000ms linear, infinite */
@keyframes hospital-marquee-scroll {
  from { transform: translateX(0px); }
  to { transform: translateX(-50%); }
}
/* animation: onlinePulse — trigger: on load; 1500ms linear; target: span.intro-online-dot */
/* animation: opacity — trigger: scroll; 200ms ease-in-out; target: div.left-menu-sticky */
```

**Reduced motion:** the site defines `prefers-reduced-motion` overrides — replicate them.

## Design Token System

**Naming fingerprint:** the 80 custom properties name like **Bootstrap** (100% confidence) — evidence: `--bs-black`, `--bs-black-rgb`, `--bs-blue`, `--bs-body-bg`, `--bs-body-bg-rgb`.

**Scopes captured:** `:root` → light (80 vars).

### Variable groups

| Group | Kind | Count | Examples |
|---|---|---|---|
| `--bs-gray` | color | 10 | `--bs-gray: #6c757d` `--bs-gray-100: #f8f9f…` |
| `--bs-border-radius` | radius | 6 | `--bs-border-radius: 0.375rem` `--bs-border…` |
| `--charcoal` | color | 4 | `--charcoal-1: #2A2A2A` `--charcoal-2: #363…` |
| `--gray` | color | 4 | `--gray-1: #7B859C` `--gray-2: #C8C8C8` |
| `--bs-body-font` | mixed | 3 | `--bs-body-font-fa…: var(--bs-font…` `--bs-…` |
| `--blue` | color | 3 | `--blue-1: #363C46` `--blue-2: #363E49` |
| `--green` | color | 3 | `--green-1: #036C5F` `--green-2: #2A6954` |
| `--bs-body-bg` | color | 2 | `--bs-body-bg: #fff` `--bs-body-bg-rgb: 255…` |
| `--bs-body-color` | color | 2 | `--bs-body-color: #212529` `--bs-body-color…` |
| `--bs-border-color` | color | 2 | `--bs-border-color: #dee2e6` `--bs-border-c…` |
| `(ungrouped)` | mixed | 41 | `--bs-black: #000` `--bs-black-rgb: 0,0,0` |

### Detected numeric scales

- `--bs-gray` — #f8f9fa / #e9ecef / #dee2e6 / #ced4da / #adb5bd / #6c757d / #495057 / #343a40 / #212529 (9 steps, colour ramp)
- `--charcoal` — #2A2A2A / #363636 / #464646 / #3F4347 (4 steps, colour ramp)
- `--gray` — #7B859C / #C8C8C8 / #F3F3F3 / #EDEDED (4 steps, colour ramp)
- `--blue` — #363C46 / #363E49 / #374151 (3 steps, colour ramp)
- `--green` — #036C5F / #2A6954 / #2F7B62 (3 steps, colour ramp)

**Tokenised coverage:** 99% of the page's most-used colours resolve to a variable — this design is genuinely tokenised, so rebuild against the variables rather than the hex values.

### Paste-ready token block

```css
:root {
  /* color */
  --bs-body-bg: #fff;
  --bs-body-color: #212529;
  --bs-code-color: #d63384;
  --bs-highlight-bg: #fff3cd;
  --bs-link-color: #0d6efd;
  --bs-link-hover-color: #0a58ca;
  --blue-1: #363C46;
  --blue-2: #363E49;
  --blue-3: #374151;
  --bs-black: #000;
  --bs-black-rgb: 0,0,0;
  --bs-blue: #0d6efd;
  --bs-body-bg-rgb: 255,255,255;
  --bs-body-color-rgb: 33,37,41;
  --bs-border-color: #dee2e6;
  --bs-border-color-translucent: rgba(0, 0, 0, 0.175);
  --bs-cyan: #0dcaf0;
  --bs-danger: #dc3545;
  --bs-danger-rgb: 220,53,69;
  --bs-dark: #212529;
  --bs-dark-rgb: 33,37,41;
  --bs-gray: #6c757d;
  --bs-gray-100: #f8f9fa;
  --bs-gray-200: #e9ecef;
  --bs-gray-300: #dee2e6;
  --bs-gray-400: #ced4da;
  --bs-gray-500: #adb5bd;
  --bs-gray-600: #6c757d;
  --bs-gray-700: #495057;
  --bs-gray-800: #343a40;
  --bs-gray-900: #212529;
  --bs-gray-dark: #343a40;
  --bs-green: #198754;
  --bs-indigo: #6610f2;
  --bs-info: #0dcaf0;
  --bs-info-rgb: 13,202,240;
  --bs-light: #f8f9fa;
  --bs-light-rgb: 248,249,250;
  --bs-orange: #fd7e14;
  --bs-pink: #d63384;
  --bs-primary: #0d6efd;
  --bs-primary-rgb: 13,110,253;
  --bs-purple: #6f42c1;
  --bs-red: #dc3545;
  --bs-secondary: #6c757d;
  --bs-secondary-rgb: 108,117,125;
  --bs-success: #198754;
  --bs-success-rgb: 25,135,84;
  --bs-teal: #20c997;
  --bs-warning: #ffc107;
  --bs-warning-rgb: 255,193,7;
  --bs-white: #fff;
  --bs-white-rgb: 255,255,255;
  --bs-yellow: #ffc107;
  --charcoal-1: #2A2A2A;
  --charcoal-2: #363636;
  --charcoal-3: #464646;
  /* font */
  --bs-body-font-weight: 400;
  --bs-body-line-height: 1.5;
  --bs-font-monospace: SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace;
}
```

**Caveats:** 36 component/width-scoped var blocks skipped

## Scroll & Reveal Motion

The page reveals content as it scrolls. Measured over a full end-to-end scroll pass:

- **slide up** — 2 elements (67% of 3 reveals)
- **fade in** — 1 element (33% of 3 reveals)

### Reveal inventory

| Animation | Properties | Duration | Easing | Target |
|---|---|---|---|---|
| `opacity` | `opacity` | 200ms | `ease-in-out` | `div.left-menu-sticky` ×1 |
| `transform` | `transform` | 200ms | `ease-in-out` | `div.left-menu-sticky` ×1 |
| `transform` | `transform` | 2800ms | `ease-in-out` | `span.mg-sw-ph-marquee-t…` ×1 |

### Paste-ready reveal CSS

```css
.reveal {
  opacity: 0;
}
.reveal.is-visible {
  animation: opacity 200ms ease-in-out both;
}

@media (prefers-reduced-motion: reduce) {
  .reveal, .reveal.is-visible { animation: none; opacity: 1; }
}
```

### How to wire it

- Observe with a single `IntersectionObserver` at `threshold: 0.15` and `rootMargin: "0px 0px -10% 0px"`, add `is-visible`, then `unobserve` — every measured reveal fired once on entry, none replayed on scroll-back.
- The page already declares `prefers-reduced-motion` overrides — ship the guard above; without it the rebuild is less accessible than the original.
- The document sets `scroll-behavior: smooth` natively — keep it; anchor jumps are part of the feel.
- 2 in-page anchor links navigate between bands, so scroll-margin on section targets matters.

## Micro-interactions

### Declared transitions

| Properties | Duration | Easing | Applies to |
|------------|----------|--------|------------|
| `color, background-color, border-color, box-shadow` | 150ms | `ease-in-out` | button (46 elements) |
| `transform` | 300ms | `ease` | element (20 elements) |
| `color, background-color, border-color` | 150ms | `ease-in-out` | link (16 elements) |
| `border-color, box-shadow` | 150ms | `ease-in-out` | interactive (11 elements) |
| `opacity, transform` | 100ms | `ease-in-out` | interactive (5 elements) |
| `background` | 200ms | `ease` | button (2 elements) |
| `border-color, box-shadow` | 200ms | `ease` | element |
| `transform` | 420ms | `cubic-bezier(0.4, 0, 0.2, 1)` | element |

### Hover states (from live stylesheets)

- `#salus-intro-card .intro-close-btn:hover` (1 elements) → background-color: rgba(0, 0, 0, 0.12); color: rgb(31, 41, 55)
- `#salus-intro-card .intro-start-btn:hover` (1 elements) → box-shadow: rgba(47, 123, 91, 0.45) 0px 6px 20px; transform: translateY(-2px)
- `#salus-launcher-button:hover` (1 elements) → box-shadow: rgba(47, 123, 91, 0.5) 0px 8px 24px; transform: scale(1.15)
- `#salus-launcher-button:hover video` (1 elements) → transform: scale(1.1)
- `a:hover` (231 elements) → color: var(--bs-link-hover-color)
- `.btn:hover` (47 elements) → background-color: var(--bs-btn-hover-bg); color: var(--bs-btn-hover-color)
- `.dropdown-item:hover` (2 elements) → background-color: var(--bs-dropdown-link-hover-bg); color: var(--bs-dropdown-link-hover-color)
- `.nav-link:hover` (16 elements) → color: var(--bs-nav-link-hover-color)

### Active / pressed states

- `._button_default_10caf_35:active` → background-color: rgb(142, 142, 142)
- `._button_primary_10caf_48:active` → background-color: rgb(102, 178, 255)
- `._button_link_10caf_61:active` → color: rgb(102, 178, 255)
- `._button_link_10caf_61 ._svg_10caf_45 :active` → fill: rgb(102, 178, 255)

### Interaction patterns

- **Sticky regions:** 1 sticky elements (headers or section rails)
- **Hover language:** predominantly *tint* (85% of 60 hover rules)
- **Cursor language:** pointer, default, text

## Component State Matrix

Past that the archetypes are indistinguishable in their measured states — what separates them is the rest styling, not the interaction.

_+12 further archetypes were measured but not tabled._

### Interaction language

- **Hover language:** dominantly *shadow*. Of the 1 of 24 archetypes that respond to hover, 100% shift shadow, 100% shift transform (one archetype can move several at once); 23 archetypes change nothing on hover.
- **Focus policy:** no measurable focus styling was resolved on any archetype — add a visible ring when rebuilding; this is an accessibility defect to fix, not a style to copy.
- **Tap targets:** median 138×38px over 224 interactive elements; 146 (65%) fall under the 44px guidance — smallest: `a.text-decoration-none` 15×31px, `a.text-blue-2` 80×16px.
- **Cursor language:** Chip / badge → `auto`, Ghost button → `pointer`, Icon button → `pointer`, Link → `pointer`, Nav item → `pointer`. 101 non-interactive elements also carry `cursor: pointer` — the page signals clickability broadly.

## Overlays & Portals

These surfaces are `display:none` at rest; they were temporarily forced measurable off-screen and restored. Every value below is real, not inferred.

| Kind | Background | Radius | Shadow | Padding | Width |
|---|---|---|---|---|---|
| Dialog — Hi! I am your Healt… | `#ffffff` | `0px` | `none` | `32px 32px` | `101131px` |
| Drawer — Welcome To MediGenc… | `#ffffff` | `0px` | `rgba(0, 0, 0, 0.075) 0px 2px 4px …` | `0px 0px` | `400px` |
| Drawer — Welcome To MediGence | `#00000000` | `0px` | `none` | `16px 16px` | `260px` |
| Drawer — Welcome To MediGence | `#00000000` | `0px` | `none` | `0px 0px` | `228px` |
| Drawer — Home Treatments Hos… | `#00000000` | `0px` | `none` | `0px 16px 16px 16px` | `283px` |
| Drawer — Your Notifications … | `#ffffff` | `0px` | `rgba(0, 0, 0, 0.075) 0px 2px 4px …` | `0px 0px` | `400px` |
| Drawer — Your Notifications | `#00000000` | `0px` | `none` | `16px 16px` | `199px` |
| Drawer — Your Notifications | `#00000000` | `0px` | `none` | `0px 0px` | `167px` |

### Layer, backdrop & entry

- **Dialog** — z-index 101, text `#212529`, 16px type, transitions `all`.
- **Drawer** — z-index 1045, text `#212529`, 16px type, transitions `transform` over 0.3s.
- **Drawer** — text `#212529`, 16px type, transitions `all`.
- **Drawer** — text `#212529`, 20px type, transitions `all`.
- **Drawer** — text `#212529`, 16px type, transitions `all`.
- **Drawer** — z-index 1045, text `#212529`, 16px type, transitions `transform` over 0.3s.
- **Drawer** — text `#212529`, 16px type, transitions `all`.
- **Drawer** — text `#212529`, 20px type, transitions `all`.

**Scrim:** modal surfaces sit on a full-screen backdrop — fill `#0000004d`, 30% opaque, at z-index 98. The page behind is dimmed, not hidden; keep it in the DOM and inert.

## Components

### Filled #2f7b62 button
**Role:** primary action

#2f7b62 background, #f8f9fa text, border-radius 8px, padding 6px 12px, DM Sans 400 16px, 1px solid rgba(0, 0, 0, 0) border, rgba(255, 255, 255, 0.15) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.075) 0px 1px 1p shadow. Transitions: color, background-color, border-color, box-shadow 0.15s, 0.15s, 0.15s, 0.15s.

### Filled #2f7b62 button
**Role:** secondary variant (8 instances)

#2f7b62 background, #f8f9fa text, border-radius 8px, padding 4px 8px, DM Sans 600 14px, 1px solid rgba(0, 0, 0, 0) border, rgba(0, 0, 0, 0.075) 0px 2px 4px 0px shadow. Transitions: color, background-color, border-color, box-shadow 0.15s, 0.15s, 0.15s, 0.15s.

### Filled #2f7b62 button
**Role:** secondary variant (6 instances)

#2f7b62 background, #f8f9fa text, border-radius 6px, padding 6px 12px, DM Sans 600 11px, 1px solid rgba(0, 0, 0, 0) border, rgba(255, 255, 255, 0.15) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.075) 0px 1px 1p shadow. Transitions: color, background-color, border-color, box-shadow 0.15s, 0.15s, 0.15s, 0.15s.

### Card — `.card` (28 instances)

#ffffff background, border-radius 16px, padding 16px 16px, `rgba(0, 0, 0, 0.15) 0px 8px 16px 0px` shadow.

### Card — `.card` (8 instances)

#ffffff background, border-radius 16px, padding 0px 0px, `rgba(0, 0, 0, 0.15) 0px 8px 16px 0px` shadow.

### Card — `.card-footer` (8 instances)

#ffffff background, border-radius 16px, padding 16px 8px, no shadow.

### Card — `.bg-white` (7 instances)

#ffffff background, border-radius 16px, padding 16px 16px, 1px solid rgb(222, 226, 230) border, `rgba(0, 0, 0, 0.075) 0px 2px 4px 0px` shadow.

### Input — select[select-one] (5 instances)

#ffffff background, 1px solid rgb(206, 212, 218) border, border-radius 4px, 31px tall, DM Sans 14px.

### Input — input[text] (3 instances)

#00000000 background, 0px none rgb(26, 26, 26) border, border-radius 0px, 40px tall, Inter 16px.

### Input — input[email] (2 instances)

#ffffff background, 1px solid rgb(206, 212, 218) border, border-radius 6px, 58px tall, DM Sans 16px. Placeholder: "provide a valid, working email".

### Text link (43 instances)

#000000 text, no underline by default, DM Sans 600 16px. Hover transition: all 0s.

### Heading stack

| Level | Sample | Font | Size | Line Height | Tracking |
|-------|--------|------|------|-------------|----------|
| H1 | Plan. Treat. Recover. | DM Sans 900 | 56px | 67.2px | normal |
| H2 | Most platforms help you fly to | DM Sans 700 | 45px | 53.76px | normal |
| H3 | Tell us what's wrong.We'll do  | DM Sans 700 | 28px | 34.568px | normal |
| H5 | Patient Help Desk Numbers : | DM Sans 500 | 16px | 19.2px | normal |

## Component Census

Additional UI inventory detected on the page, with a measured exemplar per category:

| Component | Count | Measured exemplar |
|-----------|-------|-------------------|
| Badges / chips | 16 | bg rgb(54, 54, 54) · radius 800px · pad 6px 12px · 1px solid rgba(0, 0, 0, 0) |
| Carousels | 3 | structural |

## Component API Sketch

### Props, from the measured variants

```ts
// Every union member below was measured on this page. Nothing is invented.
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'icon';
type ButtonSize = 'sm' | 'md' | 'lg' | 'xl';  // measured heights: 31 / 38 / 39 / 47px

interface ButtonProps {
  variant?: ButtonVariant;   // "primary" is the default — 9 instances
  size?: ButtonSize;
  iconOnly?: boolean;      // a square icon-only variant was measured
  children: React.ReactNode;
}

type CardVariant = 'card' | 'card' | 'card-footer' | 'bg-white';
interface CardProps {
  variant?: CardVariant;
  children: React.ReactNode;
}

interface FieldProps {
  type: 'select[select-one]' | 'input[text]' | 'input[email]';
  label: string;
  placeholder?: string;
}
```

### React + Tailwind, using the measured values

```jsx
// Primary button — measured: #2f7b62 fill, #f8f9fa text, 8px radius, 6px 12px padding, DM Sans 400 16px
export function Button({ children, ...props }) {
  return (
    <button
      className="inline-flex items-center justify-center font-normal text-base rounded-lg px-3 py-1.5 bg-[#2f7b62] text-[#f8f9fa] transition-colors duration-[150ms] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2f7b62]"
      {...props}
    >
      {children}
    </button>
  );
}

// Card — measured: #ffffff surface, 16px radius, 16px 16px padding, shadow rgba(0, 0, 0, 0.15) 0px 8px 16px 0px, 28 instances
export function Card({ children }) {
  return <div className="bg-[#ffffff] rounded-2xl px-4 py-4 shadow-[rgba(0,_0,_0,_0.15)_0px_8px_16px_0px]">{children}</div>;
}
```

_Arbitrary values (`px-[18px]`, `bg-[#4f46e5]`) appear wherever the measured number has no Tailwind scale token — that is deliberate; rounding them to the nearest token changes the design._

## Starter Components

Working React + Tailwind v4 components built from the measured values — the same numbers as the tables above, already wired to the `@theme` tokens in Quick Start. Hover, focus and active classes come from the Component State Matrix. Start here instead of from a blank file.

```tsx
// Starter components generated by DesignMD from https://medigence.com/ on 2026-11-18.
// Every value below was measured on the page. Needs the Tailwind v4 @theme block from design.md.
import * as React from 'react';

const cx = (...parts: unknown[]) => parts.filter(Boolean).join(' ');

/* ---------------------------------------------------------------- Button */
type ButtonVariant = 'primary' | 'secondary' | 'ghost';

const buttonBase = 'inline-flex items-center justify-center gap-2 whitespace-nowrap font-display text-body font-semibold rounded-md px-2 py-1 transition-shadow duration-150 ease-custom-1 disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none';

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-accent text-gray-light shadow-sm',  // measured on “View Details”
  secondary: 'bg-bg-canvas text-text-primary shadow-[rgba(255,255,255,0.15)_0px_1px_0px_0px_inset,rgba(0,0,0,0.075)_0px_1px_1…]',  // measured on “Upload reports”
  ghost: 'text-blue-dark',  // measured on “"After years of chronic back”
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({ variant = 'primary', className, ...props }: ButtonProps) {
  return <button className={cx(buttonBase, buttonVariants[variant], className)} {...props} />;
}

/* ------------------------------------------------------------------ Card */
const cardBase = 'bg-bg-canvas rounded-xl p-4 shadow-lg';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
}

export function Card({ className, ...props }: CardProps) {
  return <div className={cx(cardBase, className)} {...props} />;
}

/* ----------------------------------------------------------------- Input */
export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cx('w-full h-10 px-3 text-subheading-3 focus:outline-2 focus:outline-offset-2 focus:outline-accent placeholder:opacity-60', className)} {...props} />;
  },
);

/* -------------------------------------------------------------- TextLink */
export function TextLink({ className, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a className={cx('text-gray-deep font-semibold no-underline hover:underline underline-offset-4 transition-colors', className)} {...props} />;
}

/* ------------------------------------------------------- Layout */
export function Container({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('mx-auto w-full max-w-[1140px] px-3', className)} {...props} />;
}

export function Section({ className, ...props }: React.HTMLAttributes<HTMLElement>) {
  return <section className={cx('py-12', className)} {...props} />;
}

/* --------------------------------------------------------------- Heading */
const headingSizes = {
  1: 'text-display font-black',
  2: 'text-heading-xl font-bold',
  3: 'text-heading-lg font-bold',
  4: 'text-heading font-bold',
} as const;

export function Heading({ level = 1, className, ...props }: React.HTMLAttributes<HTMLHeadingElement> & { level?: 1 | 2 | 3 | 4 }) {
  const Tag = (["h1","h2","h3","h4"] as const)[level - 1];
  return <Tag className={cx('font-display text-balance', headingSizes[level], className)} {...props} />;
}
```

## Do's and Don'ts

### Do
- Use `#ffffff` as the canvas and build every surface from the token table above — never invent intermediate grays
- Use #2f7b62 exclusively for interactive moments (buttons, links, key fills) — it is the energy of the system
- Snap all spacing to the 4px base unit grid
- Use fully-rounded (pill, 9999px) radii for buttons and tags
- Default interactive transitions to 300ms with the extracted easing tokens

### Don't
- Do not introduce colors outside the 13-token palette extracted above
- Do not add springy/bounce motion — the source uses the timing functions listed under Tokens — Motion
- Do not stack multiple shadows — keep elevation minimal and let whitespace separate content

## Surfaces

| Level | Name | Value | Purpose |
|-------|------|-------|---------|
| 0 | Canvas | `#ffffff` | Page background — the base layer |
| 1 | Surface | `#f0fdfa` | Cards, nav bars, panels floating on the canvas |
| 2 | Accent fill | `#2f7b62` | Filled CTAs, highlight containers, brand moments |

## Elevation

- **Low:** `rgba(0, 0, 0, 0.075) 0px 2px 4px 0px` (52 uses)
- **Mid:** `rgba(255, 255, 255, 0.15) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.075) 0px 1px 1px 0px` (38 uses)
- **High:** `rgba(0, 0, 0, 0.15) 0px 8px 16px 0px` (31 uses)
- **Highest:** `rgba(0, 0, 0, 0.075) 0px 1px 2px 0px inset` (11 uses)
- **Level 4:** `rgba(0, 0, 0, 0.08) 0px 8px 32px 0px, rgba(0, 0, 0, 0.04) 0px 2px 8px 0px, rgba(255, 255, 255, 0.6) 0px 1px 1p` (1 uses)

## Imagery

107 raster images and 0 inline SVGs were found. Dominant aspect ratios: 1:1, 2.73:1, 1.16:1, 0.92:1. Media is rounded at ~9999px or more. Photography or rendered imagery carries the visual weight.

## Assets & Media

### Image inventory

| Role | Rendered | Aspect | Fit | Loading | Alt |
|---|---|---|---|---|---|
| Content | 363×343px @4.7x · jpg | 1.06:1 | cover | — | Ilizarov vs Internal Nail (PR… |
| Thumbnail | 294×212px · jpg | 1.39:1 | cover | lazy | Kidney Transplant |
| Thumbnail | 294×177px @2.6x · png | 1.66:1 | cover | lazy | Vaginoplasty |
| Thumbnail | 294×177px @2.6x · png | 1.66:1 | cover | lazy | V-Line Jaw Surgery |
| Thumbnail | 294×177px @2.6x · png | 1.66:1 | cover | lazy | Face Contouring and Tightening |
| Thumbnail | 294×177px @2.6x · png | 1.66:1 | cover | lazy | Hair Transplant |
| Thumbnail | 294×177px @2.6x · png | 1.66:1 | cover | lazy | CABG+ 2 Valve Replacement |
| Thumbnail | 184×200px @3.8x · jpg | 0.92:1 | cover | lazy | International St. Mary's Hosp… |
| Thumbnail | 184×200px @3.8x · jpg | 0.92:1 | cover | lazy | Mount Elizabeth Hospital |
| Thumbnail | 184×200px @3.8x · jpg | 0.92:1 | cover | lazy | Saudi German Hospital |
| Thumbnail | 184×200px @3.8x · jpg | 0.92:1 | cover | lazy | Acibadem International Hospit… |
| Thumbnail | 184×200px @3.8x · jpg | 0.92:1 | cover | lazy | Hospital Quironsalud Barcelona |

_+87 further images on the page._

**Image pipeline:** 99 images (40 measured in detail); 55% ship a 2× source; 78% are lazy-loaded; 100% carry alt text; average aspect 1.62:1; formats png ×55, jpg ×24, svg ×16.

### Background images

- **Decor** on `span.shadow` — `us.svg` · `background-size: contain`, position 50% 50%

### Icon system

The icons fingerprint as **lucide** (medium confidence) — viewBox 0 0 24 24, stroke-width 2 round. Install that set rather than redrawing: the geometry will match for free. They are stroke-first (88% of shapes are stroked, not filled) — keep `fill: none` and paint with `currentColor` on the stroke.

| Icon property | Measured value |
|---|---|
| Icons sampled | 6 |
| Box sizes | 16 / 18 / 22px |
| Stroke width | 2 |
| Corners / caps | round |
| Delivery | mixed |
| Icon fonts | 172 glyphs (fontAwesome ×171, generic ×1) |

### Web fonts

| Family | Format | Weight | Display | Host |
|---|---|---|---|---|
| Font Awesome 6 Free | woff2 | 400 | block | static.medigence.com |
| Font Awesome 6 Free | woff2 | 900 | block | static.medigence.com |
| Font Awesome 6 Brands | woff2 | 400 | block | static.medigence.com |

The resolved fallback stacks — copy them verbatim; the fallbacks are what the page shows before the webfont lands:

```css
--font-body: "DM Sans", sans-serif;
--font-heading: "DM Sans", sans-serif;
```

_Headings and body share one family — the hierarchy is carried by weight and size alone._

**Font delivery:** cdn from `static.medigence.com` (@font-face src static.medigence.com; @font-face src static.medigence.com). 15 faces registered, 8 actually loaded and 7 never used — do not ship the dead weights.

**Brand marks:** theme-colour `object` · a web app manifest is linked.

### Rich media

- **Video:** 3 elements, 3 autoplaying and muted on loop, no visible controls, 3 with a poster frame; sample renders 90×90px with `object-fit: cover` and 50% corners.
- **Embeds:** 1 iframe (other ×1).

_Asset notes: background-image hunt capped at 1200 elements · 3 cross-origin stylesheets could not be read for @font-face rules._

## Layout

Content is centered in a ~1140px max-width container. Sections breathe with ~48px vertical rhythm. Cards use ~16px padding. The hero heading is left-aligned.

## Page Blueprint

```text
┌──────────────────────────────────────────────────────────┐
│ HEADER                        118px · transparent on top │
├──────────────────────────────────────────────────────────┤
│ 1. HEADER                                 118px · 17% vh │
│   #ffffff · 3 cols · 341px container                     │
├──────────────────────────────────────────────────────────┤
│ 2. PRICING                               855px · 123% vh │
│   #ffffff · 2 cols · 544px container                     │
├──────────────────────────────────────────────────────────┤
│ 3. CONTENT                               985px · 141% vh │
│   #ffffff · 3 cols · 960px container                     │
├──────────────────────────────────────────────────────────┤
│ 4. CONTENT                                586px · 84% vh │
│   #0f1b2d (dark) · 2 cols · 372px container              │
├──────────────────────────────────────────────────────────┤
│ 5. CONTENT                                665px · 95% vh │
│   #f4f8f7 · 384px container                              │
├──────────────────────────────────────────────────────────┤
│ 6. CONTENT                                345px · 49% vh │
│   #ffffff · 2 cols · 936px container                     │
├──────────────────────────────────────────────────────────┤
│ 7. CONTENT                               970px · 139% vh │
│   #ffffff · 2 cols · 936px container                     │
├──────────────────────────────────────────────────────────┤
│ 8. FEATURES                             1048px · 150% vh │
│   #ffffff · 1 col · 960px container                      │
├──────────────────────────────────────────────────────────┤
│ 9. CONTENT                              1406px · 202% vh │
│   #f4f8f7 · 2 cols · 960px container                     │
├──────────────────────────────────────────────────────────┤
│ 10. CONTENT                               519px · 74% vh │
│   #ffffff · 2 cols · 936px container                     │
├──────────────────────────────────────────────────────────┤
│ 11. CONTENT                               681px · 98% vh │
│   #ffffff · 448px container                              │
├──────────────────────────────────────────────────────────┤
│ 12. CONTENT                               323px · 46% vh │
│   #ffffff · 7 cols · 960px container                     │
├──────────────────────────────────────────────────────────┤
│   … 5 further bands below, same rhythm                   │
├──────────────────────────────────────────────────────────┤
│ FOOTER                                6 columns · 1135px │
└──────────────────────────────────────────────────────────┘
```

| # | Band | Height | Background | Container | Padding | Columns |
|---|---|---|---|---|---|---|
| 1 | Header | 118px (17% vh) | `#ffffff` | 341px / 12px gutter | 8px | 3 |
| 2 | Pricing | 855px (123% vh) | `#ffffff` | 544px / 48px gutter | 0px | 2 |
| 3 | Content | 985px (141% vh) | `#ffffff` | 960px / 0px gutter | 0px | 3 |
| 4 | Content | 586px (84% vh) | `#0f1b2d` dark | 372px / 48px gutter | 0px | 2 |
| 5 | Content | 665px (95% vh) | `#f4f8f7` | 384px / 48px gutter | 0px | — |
| 6 | Content | 345px (49% vh) | `#ffffff` | 936px / 12px gutter | 0px | 2 |
| 7 | Content | 970px (139% vh) | `#ffffff` | 936px / 12px gutter | 16px / 0px | 2 |
| 8 | Features | 1048px (150% vh) | `#ffffff` | 960px / 0px gutter | 16px | 1 |
| 9 | Content | 1406px (202% vh) | `#f4f8f7` | 960px / 0px gutter | 48px / 16px | 2 |
| 10 | Content | 519px (74% vh) | `#ffffff` | 936px / 12px gutter | 0px | 2 |
| 11 | Content | 681px (98% vh) | `#ffffff` | 448px / 16px gutter | 0px | — |
| 12 | Content | 323px (46% vh) | `#ffffff` | 960px / 0px gutter | 0px | 7 |
| 13 | Pricing | 1214px (174% vh) | `#f4f8f7` | 936px / 12px gutter | 48px | 2 |
| 14 | Content | 377px (54% vh) | `#0f1b2d` dark | 528px / 16px gutter | 48px | 2 |
| 15 | Content | 526px (75% vh) | `#ffffff` | 936px / 12px gutter | 48px | 4 |
| 16 | Content | 468px (67% vh) | `#ffffff` | 440px / 12px gutter | 0px | 2 |
| 17 | Footer | 1135px (163% vh) | `#ffffff` | 925px / 16px gutter | 0px | 6 |

### How to rebuild each band

**1 · Header** — 118px tall. Background `#ffffff`; inner surfaces use `#f8f9fa` on 33% of its elements and `#2f7b62` on 17% of its elements. Content sits in a 341px container with 12px side padding, vertical padding 8px top / 8px bottom, 3 columns at a 16px gap, items no narrower than 40px. Text is `#212529` at 15.4:1 against the band, set in DM Sans 400 14px/21px on 70% of its text and DM Sans 500 16px/24px on 19% of its text.

**2 · Pricing** — 855px tall, about 123% of the viewport. Background `#ffffff`; inner surfaces use `#2f7b62` on 22% of its elements and `#f3f4f6` on 22% of its elements. Content sits in a 544px container with 48px side padding, vertical padding 0px top / 0px bottom, 2 columns at a 8px gap, items no narrower than 189px. Text is `#212529` at 15.4:1 against the band, set in DM Sans 400 16px/24px on 25% of its text and DM Sans 400 14px/21px on 13% of its text.

**3 · Content** — 985px tall, about 141% of the viewport. Background `#ffffff`; inner surfaces use `#f4f8f7` on 67% of its elements and `#000000` on 33% of its elements. Content sits in a 960px container with 0px side padding, vertical padding 0px top / 0px bottom, 3 columns at a 0px gap, items no narrower than 320px. Text is `#6c757d` at 4.7:1 against the band, set in DM Sans 400 16px/24px on 56% of its text and DM Sans 700 14px/21px on 12% of its text.

**4 · Content** — 586px tall, about 84% of the viewport. Background `#0f1b2d` (dark); inner surfaces use `#ffffff` on 100% of its elements. Content sits in a 372px container with 48px side padding, vertical padding 0px top / 0px bottom, 2 columns at a 0px gap, items no narrower than 132px. Text is `#ffffff` at 17.3:1 against the band, set in DM Sans 400 14px/21px on 33% of its text and DM Sans 400 15px/23px on 25% of its text. Watch out: this is a dark band inside a light page — text, borders and button fills all invert here.

**5 · Content** — 665px tall, about 95% of the viewport. Background `#f4f8f7`; inner surfaces use `#2f7b62` on 33% of its elements and `#f0fdf4` on 33% of its elements. Content sits in a 384px container with 48px side padding, vertical padding 0px top / 0px bottom. Text is `#6c757d` at 4.4:1 against the band, set in DM Sans 400 16px/24px on 24% of its text and DM Sans 400 14px/21px on 20% of its text.

**6 · Content** — 345px tall. Background `#ffffff`; inner surfaces use `#2f7b62` on 100% of its elements. Content sits in a 936px container with 12px side padding, vertical padding 0px top / 0px bottom, 2 columns at a 0px gap, items no narrower than 320px. Text is `#ffffff` at 1:1 against the band, set in DM Sans 700 20px/24px on 86% of its text and DM Sans 400 16px/24px on 7% of its text.

**7 · Content** — 970px tall, about 139% of the viewport. Background `#ffffff`; inner surfaces use `#2f7b62` on 33% of its elements. Content sits in a 936px container with 12px side padding, vertical padding 16px top / 0px bottom, 2 columns at a 0px gap, items no narrower than 240px. Text is `#212529` at 15.4:1 against the band, set in DM Sans 400 14px/21px on 35% of its text and DM Sans 600 16px/24px on 26% of its text.

**8 · Features** — 1048px tall, about 150% of the viewport. Background `#ffffff`; inner surfaces use `#2f7b62` on 50% of its elements. Content sits in a 960px container with 0px side padding, vertical padding 16px top / 16px bottom, a single column. Text is `#2f7b62` at 5.1:1 against the band, set in DM Sans 700 14px/21px on 23% of its text and DM Sans 400 11px/17px on 11% of its text.

### Page chrome

- **Header** — 118px tall, `position: static`, transparent until scrolled, 341px inner container, 0px side padding.
- **Footer** — 6 columns (row-cluster), column widths 158 / 158 / 158 / 158 / 158 / 158px, 1135px tall, padding 0px / 0px, 925px inner container.

## Grid & Composition

**Container widths:** 940px on 5 bands · 960px on 4 bands · 380px on 2 bands. The widest measured column is 960px — build the shell at that width and let narrower bands opt down.

### Grid recipes

| Where | Display | Columns | Gap | Align / justify |
|---|---|---|---|---|
| `div.col-6` | flex / row | 3 | 16px | center / normal |
| `div.row` | flex / row | 2 | 8px | normal / flex-start |
| `div.row` | flex / row | 3 | 0px | normal / normal |
| `div.row` | flex / row | 2 | 0px | normal / normal |
| `div.row` | flex / row | 2 | 0px | normal / normal |
| `div.row` | flex / row | 2 | 0px | normal / space-between |
| `div.row` | flex / row | 1 | 0px | normal / space-between |
| `div.row` | flex / row | 2 | 0px | normal / normal |
| `div.d-flex` | flex / row | 2 | 0px | normal / space-between |
| `div.row` | flex / row | 7 | 0px | normal / normal |

_+6 further measured containers._

### Z-index layer stack

| z | Role | Position | Element |
|---|---|---|---|
| 9999999 | Header | fixed | `div#load-progress` · 1132×5px |
| 1020 | Decor | sticky | `div.container-fluid` · 1132×46px · #0f1b2d |
| 999 | Decor | fixed | `div#salus-intro-card` · 180×198px · #fffff… |
| 10 | Badge | absolute | `span.intro-online-dot` · 12×12px · #22c55e |
| 5 | Navigation | fixed | `div.left-menu-sticky` · 59×250px |
| 5 | Decor | fixed | `div#side-sticker.d-none` · 38×139px |
| 1 | Scrim | absolute | `div.mg-sw-ph-overlay` · 405×40px |

**Z-index scale in use:** `1` · `5` · `10` · `999` · `1020` · `9999999` — reuse exactly these 6 steps, do not invent intermediate values.

**Vertical rhythm:** bands sit a median 48px apart, most commonly 48px, across 17 bands and section padding clusters at 48px (top: 48px ×4, 16px ×2, 8px ×1).

## Landing Page Anatomy

The page tells a conversion story in this order — rebuild sections in this sequence:

| Order | Section | Heading / evidence | Key elements |
|-------|---------|--------------------|--------------|
| 1 | Content section | Country Comparison Treatments Packages Hospitals Doctors Lan | CTA: "Get the Best Quote" · 1 images |
| 2 | Content section | MediGence CCP - Enterprise Infrastructure for Insurance & Co | — |
| 3 | Content section | Plan. Treat. Recover. | CTA: "Cancel" · 33 images |
| 4 | Content section | Most platforms help you fly to the hospital. We bring you home healed. | — |
| 5 | Testimonials | Real patients · Real recoveries "MediGence made my cancer tr | CTA: "Watch Hendrik's full story" + ""The treatment changed my " + ""After years of chronic ba" · 4 images |
| 6 | Content section | Get a written second opinion from India and US-fellowship-trained spec | CTA: "Get Your Second Opinion" · 4 images |
| 7 | Logo wall / social proof | Popular Destination | 12 images |
| 8 | Content section | Talk to a specialist before you decide. | CTA: "Book Video Consultation" + "Book Video Consultation" + "Book Video Consultation" · 8 images |
| 9 | Content section | Real hospital. Real price. Real inclusion list. | CTA: "See what's included" + "See what's included" + "See what's included" · 6 images |
| 10 | Content section | 600+ Hospitals. 20+ Countries. Zero Compromise on Accreditation. | CTA: "View All Hospitals" + "View Details" + "View Details" · 18 images |
| 11 | Content section | Most Searched Procedures | 16 images |
| 12 | Content section | Compare procedure costs across 20+ countries - side by side. | CTA: "COMPARE" |
| 13 | Content section | The Promises every patient deserves. | — |
| 14 | Content section | You'll never see it. You'll feel it as a faster, more accurate plan. | CTA: "Talk To Salus" |
| 15 | CTA band | Still thinking? Send your reports. We'll do the rest. | CTA: "WhatsApp us now" + "Upload reports" |
| 16 | Content section | Patient Stories | CTA: "View All Reviews" · 4 images |

**Section flow:** content → content → content → content → testimonials → content → logos → content → content → content → content → content → content → content → cta-band → content

## Signature Devices

These patterns define the site's identity — repeat them across every new page:

1. **The Pill Button Language** — every interactive element is fully rounded (9999px radius) — buttons, tags, inputs and badges share one geometry
2. **The Few-Accent Palette** — the entire interactive vocabulary runs on #2f7b62, #0d6efd — restraint is the system; adding more hues breaks it
3. **Card-on-Canvas Contrast** — #f0fdfa surfaces float on a #ffffff canvas — separation comes from background contrast, not shadows

## Content & Copy

### Copy per band

| Band | Eyebrow | Heading | CTA |
|---|---|---|---|
| Navigation | — | — | "Get the Best Quote" + "Close" |
| Hero | — | Plan. Treat. Recover. | "Search by voice" + "Search" |
| Features | — | Most platforms help you fly to the hospital… | "See the deliverable" + "Get Your Second Op… |
| Testimonials | — | — | "Watch Hendrik's full …" + ""The treatment … |
| Content | — | Get a written second opinion from India and… | "Get Your Second Opini…" + "See the full pa… |
| Logo wall | — | Popular Destination | — |
| Content | — | Talk to a specialist before you decide. | "Book Video Consultati…" + "View All Doctor… |
| Pricing | — | Real hospital. Real price. Real inclusion l… | "See what's included" + "View All Packages" |
| Gallery | — | 600+ Hospitals. 20+ Countries. Zero Comprom… | "View All Hospitals" + "View Details" |
| Content | — | Most Searched Procedures | — |
| Content | — | Compare procedure costs across 20+ countrie… | "COMPARE" |
| Features | The MediGence Promise | The Promises every patient deserves. | — |
| Pricing | — | You'll never see it. You'll feel it as a fa… | "Talk To Salus" |
| Stats | — | Still thinking? Send your reports. We'll do… | "WhatsApp us now" + "Upload reports" |

### Navigation copy

- **Items:** "Country Comparison" → `/treatment-comparison` · "Treatments" → `/hospitals/all` · "Packages" → `/packages` · "Hospitals" → `/clinics/all` · "Doctors" → `/doctors/all` · "Home" → `/` · "Neuro Rehab" → `/products/medi-rehab` · "Video Consult" → `/online-video-consultat…` · "Second Opinion" → `/products/second-opinion` · "Patient Stories" → `/patientstory/all`
- **Actions:** "Get the Best Quote" (primary) · "Close" (secondary)
- **Shape:** right alignment

### Footer columns

- **Hospitals in Countries** — Hospitals in Turkey, Hospitals in India, Hospitals in Singapore, Hospitals in UAE, Hospitals in Thailand, Hospitals in Malaysia, View All Destinations
- **Orthopedics** — Total Hip Replacement, Knee Replacement, Disc Replacement, Ankle Fusion Surgery, Hip Resurfacing Surge…, Knee Arthoscopy, Limb Lengthening
- **Cardiac Science** — Angiography, Angioplasty, CABG, Double Heart Valve Re…, AVR / MVR, Pacemaker Implant, Fontan
- **Transplants** — Kidney Transplant, Liver Transplant, Bone Marrow Transplant, Heart Transplant, Hand Transplant, Lung Transplant, Breast Cancer
- **Oncology** — Colon Cancer, Stomach Cancer, Cervical Cancer, Lung Cancer, Prostate Cancer, CAR-T, Brain Cancer
- **Neurology** — VP Shunt, Spinal Fusion, Microdiscectomy, Craniotomy, Deep Brain Stimulation, Scoliosis, Brain Tumour
- **Also in the footer** — social: facebook, linkedin, youtube, twitter, instagram, whatsapp; a newsletter sign-up; legal line "© 2026 MediGence. All Rights Reserved"

### Pricing table

| Tier | Price | Badge | CTA | Key features |
|---|---|---|---|---|
| — | 12000 USD | — | See what's included | — |
| — | 3636 USD | — | See what's included | — |
| — | 4606 USD | — | See what's included | — |
| — | 1515 USD | — | See what's included | — |
| — | 1818 USD | — | See what's included | — |

### Forms

- **Contact form** — Your Name * (text, required), Your Email * (email, required), ISD Code * (text, required), patient_number (tel, required), patient_comment (textarea, required); submits with "Get Treatment Plan in 4…" via POST.
- **Other form** — Procedure (select, required), Country A (select, required), Country B (select, required) via GET.
- **Newsletter form** — newsletter_email (email, required) via POST.

**Logo wall:** United Arab Emirates · Egypt · United Kingdom · India · Thailand · Vietnam · Italy · Singapore · Spain · Malaysia · Turkey · China — 12 marks shown as social proof.

### Voice & tone

- **Heading case:** sentence case — 68 sentence, 32 title, 0 upper across 100 headings. Match the dominant one exactly; mixing reads as a different brand.
- **Heading length:** 5.5 words on average over 41 headings — medium; a full clause per heading.
- **Person:** second person — the copy addresses the reader directly (you ×63, we ×30, i ×7).
- **Questions:** 2% of headlines are questions.
- **Reading level:** dense — 7.2 words per sentence, 5.6 letters per word.
- **Jargon:** low (0% of words).
- **CTA verbs:** "see" ×9, "get" ×6, "view" ×4, "explore" ×1, "watch" ×1, "book" ×1 — every button starts with one of these.
- **Signature phrases:** "second opinion" ×4, "plan treat" ×3, "treat recover" ×3, "written second" ×3, "platforms help" ×2, "home healed" ×2 — repeat them; they are the vocabulary of the brand.

**Document metadata:** title "Your Trusted Partner for Medical Tourism & International Healthcare | MediGence"; description "MediGence is a Global Medical Tourism Platform Helping Patients Access High-quality Treatment Options Worldwide with Personalised Care Supp…"; heading hierarchy H1 ×1 · H2 ×16 · H3 ×12; lang `en`.

## Accessibility Profile

- **Contrast discipline:** 87% of measured text usage clears WCAG AA (4.5:1)
- **Focus design:** 60 :focus rules in stylesheets
- **Reduced motion:** `prefers-reduced-motion` overrides present
- **Semantics:** 3 landmarks · 39 ARIA-carrying elements · 100% of images have alt text

## Responsive

Breakpoints declared in stylesheets: `414px`, `540px`, `575.98px`, `576px`, `640px`, `736px`, `767px`, `767.98px`, `768px`, `900px`, `991px`, `991.98px`, `992px`, `1199.98px`, `1200px`, `1366px`, `1399.98px`, `1400px`, `1500px`.

Current viewport analyzed at 1142×698 (desktop-scale view).
 The site also uses container queries for component-level responsiveness.

## Responsive Behaviour

**Strategy:** mobile-first (`min-width` queries build up) — 220 min-width rules, 88 max-width rules.

**Ladder:** the breakpoints match the **Bootstrap** scale at 50% confidence (7 of 14 values line up; 414px, 540px, 640px, 736px are custom). Tier names below come from that ladder and should be treated as a guess.

### Breakpoint matrix

| Tier | Query | Layout | Spacing | Type | Hidden / shown |
|---|---|---|---|---|---|
| <xs | `≤414px` | flex → column | margin-bottom 1em | — | — |
| <sm | `≤540px` | display block | padding-top 60px | font-size 1.6rem | — |
| sm | `≥576px` | max-width 540px | margin-left 0px | — | −2/+3 nav |
| <sm | `≤576px` | flex → column | margin-bottom 0px | — | −1/+2 nav |
| <md | `≤767px` | — | padding-left 1.5rem | font-size 1.8rem | — |
| md | `≥768px` | max-width 720px | margin-left 0px | — | −2/+3 nav |
| <md | `≤768px` | flex → column | margin-bottom 0px | font-size 13px | −4/+3 nav,mobile-on… |
| <lg | `≤991px` | min-height 460px | padding-bottom 16px | font-size 18px | — |

Across the 12 stops the ladder rewrites 450 declarations in 252 rules, the heaviest being `<md` at 80. Nothing else moves — anything not in the matrix above holds at every width.

### Mobile adaptation

- **Navigation:** collapses behind a hamburger/drawer toggle — `'.navbar-expand-sm .navbar-collap…`, `'.navbar-expand-sm .navbar-toggle…`.
- **Visibility:** 13 selectors hidden and 18 revealed by width (nav, other, mobile-only).

### Modern CSS in play

- **Container queries** are in use — components size to their container, not the viewport. Port the `@container` rules or the layout will not match at intermediate widths.
- **`prefers-reduced-motion`** is honoured by the page itself — replicate the override, do not drop it.
- **Orientation** queries are used.
- A **print** stylesheet exists.
- **Feature queries:** `(prefers-reduced-motion: reduce)` · `(prefers-reduced-motion: no-prefe…` · `(max-width: 575.98px) and (prefer…` · `(max-width: 767.98px) and (prefer…` — progressive enhancement is deliberate here.

**Fluid type:** sizes interpolate with `clamp()` / viewport units rather than stepping at breakpoints.

_Caveats: 4 further width conditions were dropped past the 12-breakpoint cap. 3 declared breakpoint values had no capturable declarations (cross-origin or nested stylesheets). rem/em lengths were converted at the assumed 16px root font size. The Bootstrap ladder covers 7 of 14 breakpoint values; 414px, 540px, 640px, 736px are custom, so treat those tier names…_

## Agent Prompt Guide

**Quick Color Reference**
- canvas: #ffffff
- primary text: #212529
- secondary text: #6c757d
- muted text: #7b859c
- brand accent: #2f7b62
- surface: #f0fdfa
- border: #dee2e6
- border strong: #0000002d

**Example Component Prompts**

1. Rebuild the full landing page in exactly this order: content → content → content → content → testimonials → content → logos → content → content → content → content → content → content → content → cta-band → content. Use the Hero & Conversion spec for the first screen, one component recipe per section, and the section rhythm from the Layout metrics.
2. Create the primary button: #2f7b62 background, #f8f9fa text, border-radius 8px, padding 6px 12px, font DM Sans 400 16px. On hover, transition color, background-color, border-color, box-shadow 0.15s, 0.15s, 0.15s, 0.15s.
3. Create a card: #ffffff background, border-radius 16px, padding 16px 16px, box-shadow `rgba(0, 0, 0, 0.15) 0px 8px 16px 0px`.
4. Create the display heading: DM Sans weight 900, 56px, line-height 1.2, #212529 on #ffffff.

## Quick Start

### CSS Custom Properties

```css
:root {
  /* Colors */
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

  /* Typography — Font Families (by role) */
  --font-display: "DM Sans", sans-serif;
  --font-body: "DM Sans", sans-serif;

  /* Typography — Scale */
  --text-display: 56px;
  --leading-display: 1.2;
  --text-heading-xl: 45px;
  --leading-heading-xl: 1.19;
  --text-heading-lg: 39px;
  --leading-heading-lg: 1.2;
  --text-heading: 32px;
  --leading-heading: 1.2;
  --text-heading-sm: 28px;
  --leading-heading-sm: 1.21;
  --text-subheading: 24px;
  --leading-subheading: 1.49;
  --text-subheading-2: 20px;
  --leading-subheading-2: 1.2;
  --text-subheading-3: 16px;
  --leading-subheading-3: 1.5;
  --text-body: 14px;
  --leading-body: 1.5;
  --text-small: 12px;
  --leading-small: 1.5;

  /* Layout */
  --page-max-width: 1140px;
  --section-gap: 48px;
  --card-padding: 16px;
  --element-gap: 8px;
  --spacing-unit: 4px;

  /* Border Radius */
  --radius-xs: 4px; /* input */
  --radius-sm: 6px; /* button, input */
  --radius-md: 8px; /* button, tag */
  --radius-lg: 10px; /* button */
  --radius-xl: 16px; /* card, image */
  --radius-2xl: 32px; /* card */
  --radius-full: 9999px; /* pills */

  /* Shadows */
  --shadow-sm: rgba(0, 0, 0, 0.075) 0px 2px 4px 0px;
  --shadow-md: rgba(255, 255, 255, 0.15) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.075) 0px 1px 1px 0px;
  --shadow-lg: rgba(0, 0, 0, 0.15) 0px 8px 16px 0px;
  --shadow-xl: rgba(0, 0, 0, 0.075) 0px 1px 2px 0px inset;
  --shadow-2xl: rgba(0, 0, 0, 0.08) 0px 8px 32px 0px, rgba(0, 0, 0, 0.04) 0px 2px 8px 0px, rgba(255, 255, 255, 0.6) 0px 1px 1p;

  /* Motion */
  --duration-instant: 100ms;
  --duration-fast: 200ms;
  --duration-base: 300ms;
  --duration-moderate: 420ms;
  --duration-slow: 2800ms;
  --ease-custom-1: ease-in-out;
  --ease-custom-2: ease;
  --ease-custom-3: linear;
  --ease-in-out-standard: cubic-bezier(0.40, 0.00, 0.20, 1.00);

  /* Iconography */
  --icon-stroke: 2;
  --icon-size: 18px;
}
```

### Tailwind v4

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

## Rebuild Checklist

Build in this order. Every item carries the measured numbers it needs — nothing here requires going back to the page.

- [ ] Paste the `:root` block from **Design Token System** — 80 custom properties across 11 naming groups. Nothing below should hard-code a value that exists there.
- [ ] Set the type scale: 56 / 45 / 39 / 32 / 28 / 24 / 20 / 16 / 14 / 12px over 10 steps, DM Sans + Inter.
- [ ] Set the spacing scale: 2 / 4 / 6 / 7 / 8 / 12 / 16 / 20px on a 4px base unit.
- [ ] Set the radius scale: 4px (input), 6px (button), 8px (button), 10px (button), 16px (button).
- [ ] Define 5 elevation steps, lightest first: `rgba(0, 0, 0, 0.075) 0px 2px 4px 0px`, `rgba(255, 255, 255, 0.15) 0px 1px 0px 0px i…`, `rgba(0, 0, 0, 0.15) 0px 8px 16px 0px`.
- [ ] Build the shell: a 960px max-width centred container with 12px side gutters, bands separated by 48px.
- [ ] Paint the canvas `#ffffff` and set the body text colour from the palette — this is a light page.
- [ ] Build the header: 118px tall, `position: sticky; top: 0`, background `#0f1b2d`.
- [ ] Fill the nav with the real labels: "Country Comparison", "Treatments", "Packages", "Hospitals", "Doctors", "Home" plus "Get the Best Quote" / "Close" on the right.
- [ ] Band 1 — **Header**: 118px tall, `#ffffff` background, 341px container, 8px top padding, 3 columns.
- [ ] Band 2 — **Pricing**: 855px tall, `#ffffff` background, 544px container, 0px top padding, 2 columns. Headline: "Plan. Treat. Recover.".
- [ ] Band 3 — **Content**: 985px tall, `#ffffff` background, 960px container, 0px top padding, 3 columns. Headline: "Most platforms help you fly to the hospital. We bring you h…".
- [ ] Band 4 — **Content**: 586px tall, `#0f1b2d` background, 372px container, 0px top padding, 2 columns.
- [ ] Band 5 — **Content**: 665px tall, `#f4f8f7` background, 384px container, 0px top padding. Headline: "Get a written second opinion from India and US-fellowship-t…".
- [ ] Band 6 — **Content**: 345px tall, `#ffffff` background, 936px container, 0px top padding, 2 columns. Headline: "Popular Destination".
- [ ] Band 7 — **Content**: 970px tall, `#ffffff` background, 936px container, 16px top padding, 2 columns. Headline: "Talk to a specialist before you decide.".
- [ ] Band 8 — **Features**: 1048px tall, `#ffffff` background, 960px container, 16px top padding. Headline: "Real hospital. Real price. Real inclusion list.".
- [ ] Band 9 — **Content**: 1406px tall, `#f4f8f7` background, 960px container, 48px top padding, 2 columns. Headline: "600+ Hospitals. 20+ Countries. Zero Compromise on Accredita…".
- [ ] Band 10 — **Content**: 519px tall, `#ffffff` background, 936px container, 0px top padding, 2 columns. Headline: "Most Searched Procedures".
- [ ] Band 11 — **Content**: 681px tall, `#ffffff` background, 448px container, 0px top padding. Headline: "Compare procedure costs across 20+ countries - side by side.".
- [ ] Band 12 — **Content**: 323px tall, `#ffffff` background, 960px container, 0px top padding, 7 columns. Headline: "The Promises every patient deserves.".
- [ ] Build the primary button: `#2f7b62` on `#f8f9fa` text, 8px radius, 6px 12px padding, DM Sans 400 16px — 9 instances on the page.
- [ ] Build the secondary button: 1px solid rgba(0, 0, 0, 0) border, 8px radius, 4px 8px padding, `#f8f9fa` text.
- [ ] Build the card: `#ffffff` surface, 16px radius, 16px 16px padding, no border, shadow `rgba(0, 0, 0, 0.15) 0px 8px 16px 0px` — 28 instances.
- [ ] Build the text input: 31px tall, 1px solid #ced4da border, 4px radius, DM Sans 14px.
- [ ] Build the footer: 6 link columns, 1135px tall, 6 social icons.
- [ ] Wire hover states in the page's own language — *shadow* on 1 of 24 archetypes. Copy the deltas from the state matrix; do not invent a lift where the page tints.
- [ ] Set the transition recipe: instant 100ms, fast 200ms, base 300ms, easing `ease-in-out`.
- [ ] Wire the scroll reveal: `opacity` on opacity over 200ms, fired once by IntersectionObserver.
- [ ] Add the breakpoint ladder: ≤414px / ≤540px / ≥576px / ≤576px / ≤767px / ≥768px / ≤768px / ≤991px / ≥992px / ≤992px / ≥1200px / ≤1200px (the Bootstrap scale), mobile-first.
- [ ] At mobile widths: collapse the nav behind a hamburger.
- [ ] Accessibility polish before shipping: 87% of text already clears 4.5:1 — fix the remainder rather than copying it; 146 tap targets sit under 44px — pad them out; there is no skip link — add one.

## Extraction Coverage

What was actually measured, and where the measurement stops. Read this before trusting a number above.

- **Scan:** 2072 elements styled · viewport 1142×698px · elapsed 5431ms.
- **Deep pass:** mode `full`, 24 scroll passes over 24 planned steps of 558px.
- **Page:** 12762px tall (18.3 viewports), grown from 12546px as lazy content materialised.
- **Lazy loading:** DOM went 2246 → 2246 nodes.
- **Virtualised list detected**. Anything measured inside it is a sample, not the whole list.
- **Frames:** 1 iframe, 1 cross-origin and therefore unreadable.
- **Bands sampled:** 12 viewport-height slices — they do not cover the whole page.
- **Stylesheets:** 5 read, 3 blocked by CORS, 3 recovered by refetch — rules in the blocked sheets are invisible to every section above.
- **States & overlays:** 8 hidden surfaces revealed and measured; 24 component archetypes resolved from 16 indexed pseudo-state rules; 12 live focus probes.
- **Restoration:** verified — every injected style and attribute was removed after measuring.
- **Inventory:** 17 sections · 16 grid containers · 7 stacking layers · 40 images, 3 font faces · 14 copy bands · 80 custom properties · 12 breakpoints analysed.

### Limits reached during the scan

- 1 cross-origin iframe skipped
- 5 further hidden overlays not measured (cap 8)
- background-image hunt capped at 1200 elements
- page has 17 top-level sections; first 14 captured
- 36 component/width-scoped var blocks skipped
- 4 further width conditions were dropped past the 12-breakpoint cap.
- 3 declared breakpoint values had no capturable declarations (cross-origin or nested stylesheets).

## Known Gaps

- 1 cross-origin iframe skipped
- no visible focus ring resolved on any sampled component
- assets: background-image hunt capped at 1200 elements
- assets: 3 cross-origin stylesheets could not be read for @font-face rules
