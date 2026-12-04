# Landing page artwork

Save generated files in the folders below. Use the exact lowercase filenames; no spaces. `npm run dev` and `npm run build` automatically detect which files exist and use them instead of the built-in illustrations. Commit the images and the regenerated `src/data/landing-assets.json` when publishing.

## Images already supplied

| Placement                | Renamed file                | Original file                                      |
| ------------------------ | --------------------------- | -------------------------------------------------- |
| Hero consultation        | `hero-consultation.webp`    | Collaborative Consultation in a Sunlit Clinic.webp |
| From arrival to recovery | `arrival-care-support.webp` | Warm Airport Welcome and Assistance.webp           |

These supplied illustrations show care and travel scenarios; they are not photographs of identified MedBridge patients or staff. Previous assets remain available for existing page fallbacks.

## Destination photographs

Folder: `public/images/destinations/`.

Generate **4:3 landscape, 1200 × 900 pixels**, delivered as WebP. Use consistent natural photography, warm daylight, calm colours and recognisable locations. Keep important landmarks within the central 80% for responsive cropping. No text, flags, logos or hospital branding.

| Filename         | Subject                                                          |
| ---------------- | ---------------------------------------------------------------- |
| `delhi.webp`     | India Gate, New Delhi's leafy avenues, warm morning light        |
| `gurgaon.webp`   | Gurgaon's modern skyline, contemporary architecture and greenery |
| `mumbai.webp`    | Gateway of India and Mumbai harbour, soft morning light          |
| `chennai.webp`   | Chennai Central's historic red-brick architecture                |
| `bangalore.webp` | Vidhana Soudha with landscaped greenery                          |
| `hyderabad.webp` | Charminar and Hyderabad's historic cityscape                     |

Suggested shared prompt: “Editorial travel photography for a medical travel website; [subject]; welcoming, calm atmosphere; warm natural daylight; realistic architecture; no words or logos; balanced 4:3 composition.”

## Procedure illustrations

Folder: `public/images/procedures/`.

Generate **1:1 square, 512 × 512 pixels**, delivered as **WebP with transparency**. Use a matching family of simple line illustrations in deep green `#0B5C4C`, optional muted sage accents, uniform stroke weight and 15% empty padding. No words, gradients, shadows, enclosing background squares or graphic surgical imagery. Icons appear at approximately 48 × 48 pixels, so details must stay simple.

| Filename                 | Subject                                       |
| ------------------------ | --------------------------------------------- |
| `knee-replacement.webp`  | Simplified knee joint                         |
| `hip-replacement.webp`   | Simplified pelvis and hip joint               |
| `cardiac-bypass.webp`    | Heart with a simple bypass pathway            |
| `cancer-treatment.webp`  | Minimal oncology awareness ribbon             |
| `liver-transplant.webp`  | Simplified liver outline                      |
| `kidney-transplant.webp` | Pair of kidneys with minimal connecting lines |
| `spine-surgery.webp`     | Short simplified section of vertebrae         |
| `ivf.webp`               | Simple fertility / embryo illustration        |

Suggested shared prompt: “Minimal healthcare line icon of [subject]; deep green #0B5C4C; muted sage accent; consistent rounded strokes; simple and legible at 48 pixels; centred with 15% padding; no text or enclosing tile; transparent background; square 1:1.”

## Patient stories

The seeded examples live in `src/data/landing-page.ts` and are explicitly labelled illustrative. Do not add generated portraits and describe them as real patients. Verified stories can replace these examples when approved patient text, image permissions and publication consent are available.

## Currency flags

Save **3:2, 600 × 400 WebP** flags in `public/images/flags/`. Exact filenames, countries and artwork instructions are in [the flag guide](flags/README.md). `npm run dev` and `npm run build` detect supplied files automatically.

## Assistant logo

Save the supplied logo as **`public/images/chatbot.webp`**. Use a **1:1 square**, at least **512 × 512 pixels**, ideally with a transparent background and light artwork for the green launcher. Development and production builds detect it automatically; the same mark appears on the launcher, assistant messages and voice search.
