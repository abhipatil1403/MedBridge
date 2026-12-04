# Catalogue maintenance

`npm run seed` previews missing hospital and doctor imports. Use `npm run seed -- --apply` to insert them. Existing provider records, reviews, cases, accounts and quotes are preserved. Matching requires exact names and cities; ambiguous affiliations remain unassigned. The import does not create hospital packages from doctor consultation fees, invent ratings or reset accounts.

`npx tsx scripts/repair-catalogue-media.ts` previews the targeted repair of original seeded media and source links. `--apply` writes it after checking that every local image is already deployed. Every write checks the original field values to preserve concurrent provider edits. A local backup is saved under `.tmp/catalogue-backup-<timestamp>.json` before applying.

The repair also quarantines the identifiable 21 November 2026 seed prices: 109 randomly assigned consultation fees and 36 hardcoded surgery estimates. It sets their compliance to `BLOCKED`, preserving the records. These are not hospital quotations. Real case quotes and later provider estimates are untouched. Publish new, hospital-specific prices through the provider portal.

Hospital media provenance: `public/images/hospitals/SOURCES.md` and `src/data/hospital-media.json`. Currency asset instructions: `public/images/flags/README.md`.
