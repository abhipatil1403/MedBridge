# Currency flag images

Generate **3:2 landscape, 600 × 400 pixels**, delivered as WebP. Save files in this folder using the exact names below. Show the complete, accurate flat flag edge-to-edge: no poles, folds, shadows, text labels, rounded corners or decorative backgrounds. Preserve official symbols, colours and orientation. Smaller original ratios may be letterboxed into 3:2 rather than stretching their designs.

| Filename   | Flag                                                       |
| ---------- | ---------------------------------------------------------- |
| `usd.webp` | United States                                              |
| `aed.webp` | United Arab Emirates                                       |
| `sar.webp` | Saudi Arabia, including the accurate inscription and sword |
| `gbp.webp` | United Kingdom (Union Flag)                                |
| `eur.webp` | European Union (12 gold stars on blue)                     |
| `inr.webp` | India, including the 24-spoke Ashoka Chakra                |
| `bdt.webp` | Bangladesh                                                 |
| `kes.webp` | Kenya, including the shield and spears                     |
| `ngn.webp` | Nigeria                                                    |
| `rub.webp` | Russia                                                     |

The selector uses compact country labels until an image exists. `npm run dev` / `npm run build` detect supplied flags automatically; commit the regenerated `src/data/currency-flag-assets.json` together with the images. The selector keeps the currency code beside the flag so the value remains unambiguous.
