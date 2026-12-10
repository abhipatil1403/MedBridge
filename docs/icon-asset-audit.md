# Supplied icon audit — 10 December 2026

118 supplied PNGs inspected visually and checked for alpha transparency across both batches. No byte-identical files. Two semantic duplicates consolidated in the first batch; 116 source glyphs remain. 68 filenames normalised to descriptive kebab-case names. The 3 non-square originals retain their source dimensions; every runtime copy is square, transparent and padded consistently.

## Integration

- 108 existing React icon names use supplied artwork across public pages, dashboards, forms and consultation controls. Aliases retain their original import names.
- Current text colour is applied through an SVG alpha mask, preserving white icons on primary buttons, muted states, semantic warning/danger colours and focus/animation classes.
- Rating stars select the filled asset and retain the existing per-star fractional clipping.
- The assistant fallback uses assistant-mark; supplied chatbot and WhatsApp brand images remain intact.
- Procedure photographs remain preferred; their missing-image alternatives now use the supplied joint/organ/clinical glyphs.
- The independent agent dashboard bundles 15 small assets locally, so its Docker deployment does not depend on the website origin.
- Print receipt controls use the supplied printer asset. Diagrams and third-party video/brand assets are not interface icons and remain unchanged.
- Original PNGs: 32.98 MiB. All 116 runtime WebPs combined: 781.8 KiB. The website references the small copies, not the generation-sized PNGs.

## Remaining artwork

None for the 108 interface icon names currently imported by the website. The final 11 supplied drawings now replace Award, BellRing, CalendarDays, Filter, Info, Languages, LayoutGrid, List, MessagesSquare, Paperclip and X. The plain X and circled X remain distinct. Lucide is retained only for TypeScript prop types, not rendered icon fallbacks.

## Consolidated duplicates

| Removed alternate | Retained original | Code alias |
| --- | --- | --- |
| Minimal Dark Teal Profile Icon.png | user.png | UserRound → User |
| Minimal Teal Outline Pencil.png | edit.png | Pencil → Edit |

FileCheck also shares file-check2.png. These are aliases, not missing assets. Local original backups are under ignored .tmp/icon-original-backup/ and are not deployed.

## Filename changes

| Supplied filename | Canonical filename |
| --- | --- |
| A and 文 Icon Duo.png | languages.png |
| Dark Green Outline Filter Icon.png | filter.png |
| Dark Teal Rounded X Icon.png | x.png |
| Forest Green Bulleted List Icon.png | list.png |
| Forest Green Chat Bubble Icon.png | messages-square.png |
| Forest Green Information Icon.png | info.png |
| Forest Green Paperclip Icon.png | paperclip.png |
| Forest Green Ringing Bell Icon.png | bell-ring.png |
| Four Rounded Squares Grid.png | layout-grid.png |
| Minimal Green Medal Ribbon Icon.png | award.png |
| Minimalist Green Calendar Icon.png | calendar-days.png |
| Dark Teal Awareness Ribbon.png | ribbon.png |
| Dark Teal Circular Refresh Arrow.png | refresh-cw.png |
| Dark Teal Hamburger Menu Icon.png | menu.png |
| Dark Teal Magnifying Glass Icon.png | search.png |
| Dark Teal Outline Speech Bubble.png | message-square.png |
| Dark Teal Outlined Price Tag.png | tag.png |
| Dark Teal Rounded Square Icon.png | square.png |
| Deep Teal Rounded Plus Sign.png | plus.png |
| Golden Orange Star Outline.png | star.png |
| Golden Rounded Star.png | star-filled.png |
| Green Outline Airplane Icon.png | plane.png |
| Minimal Dark Green Printer Icon.png | printer.png |
| Minimal Red Outline Trash Can Icon.png | trash2.png |
| Minimal Teal Delivery Truck Icon.png | truck.png |
| Minimal Teal House Outline.png | home.png |
| Minimal Teal Location Pin Icon.png | map-pin.png |
| Minimal Teal Padlock Icon.png | lock.png |
| Minimal Teal Spine Icon.png | spine.png |
| Minimal Teal Telephone Handset Outline.png | phone.png |
| Minimal Teal User Profile Icon.png | user.png |
| Minimal Teal Video Camera Icon.png | video.png |
| Minimalist Balance Scale Icon.png | scale.png |
| Minimalist Dark Teal Envelope Icon.png | mail.png |
| Minimalist Dark Teal Knee Joint Icon.png | knee-joint.png |
| Minimalist Dark Teal Settings Gear.png | settings.png |
| Minimalist Dark Teal Upload Icon.png | upload.png |
| Minimalist Teal Back Arrow Panel.png | panel-left-close.png |
| Minimalist Teal Liver Outline.png | liver.png |
| Minimalist Teal Loading Arc.png | loader-circle.png |
| Minimalist Teal Paper Airplane Icon.png | send.png |
| Minimalist Teal Person Icon.png | person-standing.png |
| Minimalist Teal Sidebar Arrow Icon.png | panel-left-open.png |
| Minimalist Teal Stethoscope Icon.png | stethoscope.png |
| Monitor Upload Arrow Icon.png | monitor-up.png |
| Muted Phone Call Icon.png | phone-off.png |
| Muted Video Camera Icon.png | video-off.png |
| No Image Available Icon.png | image-off.png |
| Open Book Outline Icon.png | book-open.png |
| Orange Shield Alert Icon.png | shield-alert.png |
| Red Circle with Rounded X.png | x-circle.png |
| Teal Chat Bubble Outline.png | message-circle.png |
| Teal Circular Reset Clock Icon.png | history.png |
| Teal Circular User Avatar Icon.png | user-circle.png |
| Teal Dashboard Analytics Icon.png | layout-dashboard.png |
| Teal Exit Door Icon.png | log-out.png |
| Teal Kidney Outline Icon.png | kidney.png |
| Teal Layered Stack Icon.png | layers.png |
| Teal Medical Shield Icon.png | shield-plus.png |
| Teal Microphone Stand Icon.png | mic.png |
| Teal Muted Microphone Icon.png | mic-off.png |
| Teal Phone Call Icon.png | phone-call.png |
| Teal Rounded Square User Icon.png | user-square2.png |
| Teal Shield with Checkmark.png | shield-check.png |
| Teal User Profile Check Icon.png | user-check.png |
| Unified Team Group Icon.png | users.png |
| Upward Trending Zigzag Arrow.png | trending-up.png |
| hip-replacement.png | hip-joint.png |

## Maintenance

Verification: TypeScript check passed; agent syntax check passed; all 8 existing agent dashboard tests passed. Static React rendering checked all 108 mapped exports, unique mask IDs, filled-star selection and existing asset paths. All 116 runtime assets were checked for square dimensions and alpha transparency. No browser session or full production build was run.

After adding or updating a canonical source PNG, run:

```powershell
node scripts/prepare-ui-icons.mjs
node agent-ops/scripts/assets.mjs
```

For any future icon, add a matching export to src/components/ui-icons.tsx and mapping to src/data/ui-icon-assets.json. The source PNG and corresponding web/*.webp are two intentional formats of one asset, not duplicate glyphs.
