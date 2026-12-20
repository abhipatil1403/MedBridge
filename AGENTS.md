# Working on MedBridge India

MedBridge coordinates international care in India across patients, families, clinical teams and service partners. Continue the existing Next.js and Supabase application. Preserve the deployed data model and the separate agent operations service.

## Start here

1. Read [Implementation status](docs/IMPLEMENTATION-STATUS.md) and [Remaining work](docs/REMAINING-WORK.md). Compare their baseline commit with `git log -5 --oneline`, `git status --short --branch` and the current diff. Keep unrelated work intact.
2. For a new takeover start with a short read-only delta audit. For an explicit implementation request, continue into the authorised work after checking the relevant code. Avoid repeating a full audit for each change.
3. Follow the feature from its page and navigation to the authenticated handler, database function, permissions, notifications, recipient screen and tests. Check the latest migration defining each object. A migration on disk proves only that the SQL exists.
4. Check the [permissions](docs/ROLE-PERMISSIONS.md) and [AI capabilities](docs/AI-CAPABILITIES.md) before changing access or assistant behaviour. Keep [architecture](docs/PROJECT-ARCHITECTURE.md), [inventory](docs/FEATURE-INVENTORY.md), [deployment](docs/DEPLOYMENT-GUIDE.md) and [changelog](docs/CHANGELOG.md) current when their subject changes.

## User preferences

- Work directly in the existing repository. Prefer small file edits and focused checks. Avoid desktop takeover, image generation and unnecessary expensive runs. Briefly report commands and results. Give asset prompts with exact filenames, dimensions, crop and backgrounds when new artwork is needed.
- Keep incremental operating costs at zero. Reuse existing quotas, PostgreSQL, browser processing and open-source packages. Explain commercial, professional or institutional dependencies. Never sign up, upgrade or introduce a required paid integration without explicit approval.
- The user normally runs deployment and Git commands in Windows PowerShell. Provide commands for all relevant changes, including new files, lockfiles, migrations, tests and assets. Commit, push, modify live data or send external messages only when requested. Inspect staged changes first. Never include secrets, storage states, private records or unrelated generated files.
- Give direct results, remaining limitations and verification steps. Separate local tests, browser fixtures, staging and production. Never claim live success from CI alone.

## Engineering boundaries

- Enforce identity, active status, role, ownership, delegation and current assignment on the server. Derive the actor from the session. Guard privileged Supabase reads explicitly. Keep service credentials server-only. Reject stale actions after reassignment or revocation.
- Keep the existing staff route `/workspace/operations`. The shared role-specific Care operations page lives at `/workspace/care-services`. Preserve the negative navigation tests.
- Use forward-only incremental migrations. Preserve data and deployed migration history. Include grants, RLS, state transitions, concurrency handling, duplicate prevention, failure recovery and negative tests. Never reset production or relax permissions to make a test pass.
- Keep clinical decisions with qualified professionals. Do not invent providers, prices, availability, credentials, outcomes, ratings or testimonials. Respect source permissions, attribution, request limits and consent. Use disposable synthetic data for tests.
- Require explicit confirmation for consequential actions and retain approval boundaries. A proposal, a sent request, a confirmed reservation and a completed service are distinct events. Avoid logging medical details, account secrets or raw location data.
- Protect the existing review-renewal and residual-planning research, experiments and baselines. Report measured findings with limitations. Novelty requires separate literature and experimental evidence.

## Visual conventions

Inspect `src/app/globals.css`, `src/app/layout.tsx`, `src/components/portal-shell.tsx` and neighbouring screens first. Use Plus Jakarta Sans and Inter, medium headings, restrained tracking, readable body text and high contrast. Preserve navy #0B1F3A, green #0B5C4C, slate #475569 and light surfaces #FFFFFF, #FAFAF9 and #F4F5F4. Public sections generally use a centred 1120px shell. Use pill controls, 16px cards, 24px callouts, hairlines, modest elevation and visible keyboard focus. Avoid decorative motion, dark bands, excessive whitespace and generic filler.

Reuse `public/images/icons/`, `src/components/ui-icons.tsx`, `ui-icon.tsx`, `workspace-nav-icons.tsx` and `action-arrow.tsx` in that component directory. Match the icon to the action, keep chevrons and arrows optically consistent, and reserve stars for ratings. Check mobile, loading, empty, permission-denied, error and success states. Use the language context, existing locale packs and currency controls.

## Before handoff

Run the relevant checks in [Deployment guide](docs/DEPLOYMENT-GUIDE.md). Include successful and denied paths. Do not weaken assertions. For database changes give the migration filename, copy command, verification SQL and recovery plan. List exactly what was run, what remains unverified and where each role sees its results.
