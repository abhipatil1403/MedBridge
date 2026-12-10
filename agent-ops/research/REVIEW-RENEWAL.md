# Dependency-aware renewal of human reviews

This is a working research prototype and MedBridge integration. It is **not an established novel algorithm or a paper-ready performance claim**. Dependency tracking, incremental recomputation, version-bound approval, invalidation and graph reachability are prior ideas. The research question is whether distinguishing generation inputs, material review evidence, shared decision scope and execution predicates provides a measurable benefit over strong cached approval systems. The included strong baseline currently ties the proposed method on renewal counts.

## Concrete behavior

A patient has a payment draft, a coordination draft explicitly linked to it, and an independent appointment draft. Changing the hospital estimate rebuilds the payment draft, renews the coordination review without rebuilding that draft, and preserves the appointment review when its own inputs are unchanged. Changing an avatar preserves all three reviews. Revoking the recipient's access blocks delivery; restoring access requires a new review because the authority generation advanced. An updated patient message makes the old conversation draft ineligible.

This preserves unaffected reviews rather than inventing facts, medical advice, prices, consent or permissions. Linking requires an administrator's explicit decision and reason. No system can infer every unstated human dependency: omitted declarations are a limitation.

## Contract and implementation

`src/review-renewal.mjs` implements a deterministic domain-neutral reference engine. Each action declares its exact effect (including destination), computation keys, material review keys, upstream computation parents and finite guards. Shared constraints connect actions into an evidence cohort. `prepareWorkflow` binds generation inputs; `reviewRenewal` classifies current work; `rebuildAction` discards the old approval; `approveWorkflow` issues a reviewer-bound, expiring approval; `consumeAction` rejects replay. The in-memory engine is a model, not an authentication boundary or durable effect store.

The PostgreSQL migration is the durable MedBridge adapter. It observes current source projections, records generation/review bases, preserves decision history, advances authority generations, computes connected review scopes, and exposes guarded review/claim/effect RPCs. The browser receives a hash of the complete current basis. Approval must present that exact token and revision. The database recomputes the basis before accepting it. Hashes detect changes; they are not secret capabilities or proof that a person read the screen.

There are two hash encodings: JavaScript uses sorted canonical JSON; PostgreSQL hashes its deterministic JSONB text. Tokens are compared only within their respective implementation, never across encodings. Policy changes must bump the policy version and require renewed approvals. The runtime configuration always enables renewal; legacy test fixtures may omit the flag, but production has no environment switch that disables it.

The SQL adapter supports existing case replies, consultation/ledger/partner reminders, outreach emails and evidence-based publications. Case replies select appointment and/or payment dependencies according to their routes. Source identity, query results, current question, recipient information and explicit authority generations are tracked. Missing rows and empty/latest-message query results are represented explicitly. New rows can change those results. Publication evidence acceptance and source permission restoration advance generations. An article brief changing from queued to drafted is a lifecycle change, not a generation-input change.

Replacement requests reject the old email/article draft and atomically create a targeted worker job. That job drafts only the selected contact/campaign or brief, uses a distinct dedupe key and the existing model budget, and never inherits approval. Old links are removed and affected peers renewed; the operator links the replacement deliberately. Ineligible sources/contacts remain blocked. Case replies use the local deterministic refresh path instead of sending patient questions to a model.

## Renewal procedure

1. Read the action and its declared evidence, including connected peers and shared predicates.
2. Compare current generation input/effect bindings with the prepared bindings. A mismatch requires rebuilding.
3. Compare the current material evidence/policy/cohort bindings with the approved bindings. A mismatch, absent review or expiry requires human review.
4. Evaluate guards and shared predicates against fresh facts. Missing input fails closed, including inside a negation or a short-circuited branch.
5. Propagate upstream computation invalidity/blocking to downstream computations. Preserve unrelated actions.
6. At approval, compare the displayed token and revision with freshly observed evidence; retain an immutable decision record.
7. Immediately before a portal effect, compare the stored approval basis, expiry, reviewer authority and lease again under the database fence; commit the effect and its unique receipt in that transaction.

The reference implementation uses bounded scans and fixed-point passes; it does not claim asymptotically optimal incremental maintenance. Cohort projections can be quadratic in cohort size. SQL links are bounded to 19 direct related actions per request and snapshots fail closed above 50 connected actions. Finite predicates support equality, membership, numeric comparisons, presence, Boolean composition and a sum ceiling. They execute no user SQL, JavaScript or model verdicts.

## Safety argument and assumptions

For a successful **portal effect**, the guard establishes that the action's stored effect and material evidence equal those covered by a current named administrator review, its predicates hold, and its lease is current. The effect transaction holds the same advisory fence acquired by every tracked source writer before row mutation. Therefore a participating source writer either commits before the guard observes its result or waits until the effect transaction finishes. A relevant write cannot slip between the successful guard and the portal effect. A unique action receipt prevents duplicate portal effects on replay. This is a proof sketch under the assumptions below, not a mechanically verified theorem.

Assumptions: all relevant facts are declared; source mutations use the installed triggers; database owners do not bypass/disable the protocol; service credentials and admin sessions are trusted; the clock is sufficiently trustworthy; database transactions finish in bounded time; and policy changes advance the policy version. Direct privileged SQL can defeat application invariants. Foreign systems and undeclared facts are outside this guarantee. Decision-history immutability is enforced for the service/browser roles, not against a database owner.

The fence is deliberately **one coarse PostgreSQL advisory transaction lock**, including tracked inserts, updates, deletes and truncates. This favors understandable correctness at current low volume and can become a throughput bottleneck. It is not a distributed architecture or an atomic multi-action batch. Linking reviews couples evidence, not payment reservations or all-or-nothing delivery. A successful message can itself change a conversation and make another draft obsolete.

SMTP is external: permission can change after the final database guard but before the remote server accepts a message. That race is not eliminated. The implementation preserves uncertain outcomes and does not blindly retry them. Do not claim end-to-end exactly-once email delivery or atomic consent revocation across providers.

## Verification and reproducibility

Run the commands in the agent-ops README. Unit tests cover canonicalization, missing inputs, guard/policy changes, transitive dependencies, expiry, revocation/restoration, selective regeneration, replay and finite reference scenarios. DOM tests cover evidence escaping, displayed-token submission and confirmation. Local PostgreSQL tests apply the real migration chain to a synthetic minimal portal schema, then exercise renewal, all four action kinds, replacement job creation, legacy RPC restrictions, role privileges, immutable history and idempotent portal effects. The race test uses two database connections: a source writer holds the fence, then a portal effect waits and rejects the changed basis after that writer commits. This is a focused concurrency regression, not exhaustive model checking or a load test.

The disposable schema is not a substitute for a staging migration against a realistic copy of the full portal schema. No live credentials, patient data, model calls or SMTP are needed for these checks. The runner stops its own local server and removes only its uniquely named test database. Its test cluster uses trust authentication bound to loopback and is never a production configuration.

## Benchmark and interpretation

`npm run benchmark:reviews` writes raw CSV and JSON/Markdown summaries under `research/results`. It runs 40 deterministic seeds, 12 change scenarios and three domain labels: care, procurement and refunds. **The domain labels reuse the same graph; they are not three independent real-world datasets.** Seeds vary amounts without crossing new behavioral boundaries. Any narrow confidence interval is descriptive of these fixtures and does not establish population-level generalization.

Comparators are independently coded local strategies, not reproductions of named papers:

| Strategy | Definition |
|---|---|
| Full rebuild | Regenerate and review every action on any change |
| Record cached | Reuse computations locally, renew every review on a record-level change |
| Dependency cached | Track material fields, computation dependencies, groups and fresh predicates; strong comparator |
| Local-only ablation | Omit cross-action review scope |
| TTL only | Retain approvals until expiry, regardless of changed inputs |
| Proposed | The reference renewal engine, including binding hashes and validation |

The hand-specified reference lists the expected changed/blocked/regenerated actions per finite scenario. Tests check those lists separately from the benchmark strategies. Every strategy uses the same idealized fresh reference commit guard. Therefore zero invalid commits in this simulation is **by construction**, not a measured security result. Stale execution attempts and guard blocks expose weak strategies; unnecessary renewals and regeneration counts expose avoidable work. Latency is actual local JavaScript timing, includes unequal implementation overhead, and excludes database/network/model/human time. It is not a production throughput result. No dollar costs or human-time savings are invented.

The strong comparator ties the proposed method's renewal and regeneration counts on these fixtures. The proposed implementation incurs more hashing/validation overhead. This is evidence **against claiming an algorithmic advantage from this benchmark**. The implemented system provides an executable, auditable basis for further research. Before submitting a paper, add independently annotated real workflow traces, adversarial multi-change sequences, realistic cohort sizes and concurrency/load experiments, a human-review study if claiming human savings, and faithful implementations of the closest published methods. Ablations alone cannot establish novelty.

## Deploy and operate

1. Keep a normal database backup. Pause agent operations and stop the old worker so an in-flight legacy external send cannot overlap rollout. Resolve existing unknown email deliveries manually; do not mark them safe automatically.
2. Apply missing migrations through `202612100001_dependency_aware_review_renewal.sql` in order. The new migration is transactional and resets existing approved drafts to proposed, with incremented revisions. Do not rerun an already applied migration.
3. Deploy dashboard and worker from the same revision. Start them against the migrated project. The worker refuses to dispatch if the renewal health RPC is absent. The overview shows review-guard readiness.
4. Open a pending review as an active admin. Inspect its records, linked drafts and complete content. Approve it; the worker rechecks. Edit an irrelevant avatar in staging and verify retention; change a relevant quote and verify renewal. Use staging records, not real patient messages, for this smoke test.
5. Resume processing. Keep email disabled until its existing sender and permission requirements are met. Model-driven replacements require the configured drafting provider and available budget; the local demo/benchmark do not.

For an operational rollback, pause/stop workers and keep the new schema and history. Redeploy only compatible application versions. The legacy approval RPC intentionally rejects tokenless approvals; an old application is not a safe rollback target. Do not drop review records, remove the fence, recertify old approvals or rewrite receipts to force execution. Fix forward and rerun the database checks.

## Explain it to the supervisor

“Our implemented mechanism binds an approval to the exact action, relevant evidence, authority generation and linked decision scope. When a source changes, it distinguishes fresh computation from fresh human review and preserves independent approvals. PostgreSQL enforces a final transactional guard for portal effects. We can demonstrate the behavior and reproduce the tests. Our strong cached comparator currently matches it, so we are not yet claiming a new algorithmic research contribution; the experiment makes that limitation visible.”
