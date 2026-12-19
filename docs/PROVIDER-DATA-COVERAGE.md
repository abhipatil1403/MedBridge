# Provider discovery, review and live catalogue publishing

## What is implemented

Source research now runs two provider connectors alongside its reference connectors:

- `osm_providers`: twelve registered city samples, at most 25 map elements per request, one request per source per day at most and a weekly scheduled refresh. Hospital/clinic/practice discovery retains OpenStreetMap identity, location, licence and attribution. A city sample is not a complete registry.
- `official_providers`: structured Hospital and Person-with-medicalSpecialty data on explicitly permitted official pages. Requires a current permission review, allowlisted hostname, city, readable permitting robots policy and two request slots (robots plus page). It does not crawl links, bypass robots, or invent doctors when a page lacks structured data. Physician organization records are not treated as individual doctors.

Both connectors stage candidates in a private queue and checkpoint each record. Source failures remain visible and do not become fake successful imports. Exact source/external-ID duplicates are idempotent. Candidate snapshots and reviewed decisions are preserved; refreshed feeds update last-seen time rather than overwriting reviewed facts. Changes to an existing published listing require the existing catalogue administration workflow.

Provider review supports publish, reject and linking an existing duplicate. Publishing requires a named active admin, the displayed pending revision, verified name/city, official HTTPS reference and a review note. Individual doctors additionally require an official individual-person candidate, specialty and registration reference. A map practice cannot become a doctor through a dropdown. References are human-reviewed assertions, not automatic registry authentication. Publication serializes same-name/city inserts, rejects possible duplicates and writes catalogue plus provenance plus audit in one SQL transaction. Existing records are never overwritten. Reviews cannot be replayed.

Optional service/disease claims require an explicit name and HTTPS reference per line. These appear in the public provenance page as reported services. They do not create prices, treatment quotes, procedure estimates, accreditations or medical eligibility claims. New listing credentials remain uncertified; ratings and prices remain blank. Duplicate linking records provenance only and does not modify the target profile.

## Outputs

Run history shows readable outcomes, the exact job's drafts, new provider candidates, and linked findings/evidence snapshots. Diagnostics are collapsed. Links lead to review/setup workspaces. Older runs predate output linking; their output history cannot be reconstructed reliably. Content drafts remain in Review inbox, published content in Content studio/Publications, research references in Evidence library, provider discoveries in Provider review, and operational findings in the agent workspace. No campaigns/contacts or no briefs produces explicit setup instructions.

The public `/provider-data` page lists recent review provenance and service references with licence attribution; the footer links to it. It lists up to 100 recent records, not all catalogue entries. Existing public hospital and doctor pages consume the catalogue tables into which approved candidates are inserted. Review does not certify clinical competence or completeness.

## Deployment order

1. Pause System controls and stop any old local worker.
2. Apply `supabase/migrations/202612190001_provider_pipeline.sql` ONCE in the existing Supabase project, after earlier agent/review/free-runtime migrations. It changes the source kind constraint, creates private candidate/output tables and promotion RPCs, and creates publicly readable provenance. It does not start scraping automatically or insert public providers.
3. In the AGENTS Vercel project, set `AGENTOPS_ALLOWED_SOURCE_HOSTS` to `www.ebi.ac.uk,api.worldbank.org,clinicaltrials.gov,overpass-api.de`. Append exact official hospital hostnames only after checking their collection/reuse conditions. An explicitly configured older allowlist overrides the code default, so it must be updated.
4. Deploy BOTH Vercel projects: agents for connector/review/output UI; main website for public provenance/footer and the prior admin subtitle fix. No paid plan is required by these changes.
5. Open Provider review > Register map discovery. Read/accept the licence and sampling limitations. This creates twelve sources without harvesting contacts or claiming partnerships.
6. Resume the system and queue Source research once. The existing half-hour worker schedule handles it in slices; this can take multiple turns. Source registry reports timeouts/HTTP errors; repeated triggering cannot bypass source caps.
7. For doctors, add a Source registry source with connector `official_providers`, its city, official profile/roster URL, permission reference/note, at least two daily requests, and a current permission review. Its exact hostname must be allowlisted. Pages without suitable structured records yield zero candidates; this is visible, not substituted with invented data.
8. Inspect candidates in Provider review. Verify branch identity against the official site. Use the existing hospital/provider catalogue to look up duplicate UUIDs when linking. Review optional service claims line by line (`service name | https://official-reference`). Confirm publication to insert a new live listing. Rejected candidates remain in history.
9. Check `/hospitals` or `/doctors` for the published name/city, then `/provider-data` for provenance. Existing filters can hide incomplete entries; do not assign fake costs/ratings to satisfy filters.

The previous public Overpass validation returned HTTP 502. This implementation does not claim a successful live dataset collection or publication. External availability and your live schema/configuration require the controlled deployment check above. Automated tests use local disposable database tables matching the insert columns, not the full live schema.

## Coverage and licensing

Provider review shows discovered/pending/published/duplicate/rejected counts by sampled city and individual-doctor candidate counts. Cities not listed have no collected candidates; zero candidates may mean no results or a failed source, so also inspect Source registry. Supported cities initially: Delhi, Mumbai, Bengaluru, Chennai, Hyderabad, Pune, Kolkata, Ahmedabad, Jaipur, Lucknow, Kochi and Chandigarh. Boundaries are 18 km circles, not legal city boundaries. Twenty-five elements is a bounded discovery sample; neither city totals nor disease completeness are claimed. Service assertions appear only when a reviewer supplies references; missing assertions remain unknown.

OpenStreetMap-derived data must retain ODbL attribution/share-alike obligations when distributed as a derived database. `/provider-data` and footer provide attribution; review the applicable database distribution obligations before exporting or combining datasets commercially. Google Maps is not bulk scraped: its published policies restrict copying Maps content into a separate directory. No photos, review text, contact lists or medical credentials are copied from Maps.

The offline `node scripts/discover-providers.mjs Pune` collector remains available for review files. It does not write directly to production or bypass the candidate queue.

## Verification

`npm test` and `npm run check` inside `agent-ops`; root `npm run typecheck`. `npm run test:review-db` exercises new migration, candidate staging/deduplication, admin restriction, catalogue insert/provenance, replay prevention, map-practice rejection, queue fairness and existing two-connection approval race checks in disposable LOCAL PostgreSQL. Windows can use `$env:REVIEW_TEST_PG_PORT='15439'`. No live credentials or model calls are used by those tests.

References: https://www.openstreetmap.org/copyright and https://developers.google.com/maps/documentation/places/web-service/policies.
