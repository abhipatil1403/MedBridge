# Icon sizing audit — 10 December 2026

## Coverage

Source audit of 202 TSX files, including 67 page routes, the shared public navbar,
all seven role portal configurations, AI and consultation workspaces, report and
booking controls, feedback and dialogs. CSS inspection includes the global sheet,
the three component CSS modules, and the independent agent dashboard stylesheet
and renderer. Source coverage includes components that may not be reachable on a
deployed route; this is not a record of visiting every page in a browser.

## Corrections

- Shared down-chevrons are fixed at 14 px, including language, currency, account,
  search filters, AI history and FAQ disclosure controls. Conflicting width/height
  utility classes were removed from those controls.
- Normalised 74 explicit icon sizes across 25 components to the established UI
  scale. Examples: 13 → 14, 15 → 16, 17 → 18, 19/21 → 20, 22/23/25 → 24,
  26 → 28 and 30 → 32. Directional actions use 16 px independently.
- Shared icons no longer shrink horizontally when an adjacent label wraps. Their
  square viewport and vertical alignment are explicit.
- Journey phase icons now use a matching 24 px CSS box. The compact procedure
  arrow rule now sets both width and height instead of width alone.
- Independent agent dashboard action arrows match the website's 16 px box and
  optical inset. Agent card icons use 20 px; empty-state icons use 24 px.
- All role sidebar navigation icons remain 18 px and retain the distinct semantic
  mappings from the earlier sidebar audit.

## Intentional differences

Sizes describe UI roles, not one universal size for every icon. Small indicators
and dropdowns use 12/14 px; inline actions use 16 px; navigation and account rows
use 18 px; controls use 20 px; feature/card symbols use 24/28/32 px; larger empty
states retain their explicit sizes. Voice capture and its success state both use
44 px. Rating stars remain 17 px because fractional fills clip against that exact
width. Logos, flags, anatomy illustrations and diagram canvases are separate
visual assets and retain their intended aspect ratios.

## Verification boundary

Validation uses TypeScript, source/stylesheet checks, static React rendering,
asset existence and alpha checks, distinct-navigation checks for all seven roles,
and the existing independent-dashboard DOM tests. No browser control or full
production build was run, following the user's earlier request to keep those
checks lightweight. A source audit cannot establish visual correctness at every
viewport or prove the currently deployed site matches local files.
