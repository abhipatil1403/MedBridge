# Residual Approval Planner

The default service/CLI now uses the [hybrid planner](HYBRID-PLANNER.md), which
adds compact dense search and a Node HiGHS fallback. The original version 2
algorithm/results below remain available as explicit legacy strategies. See
`HYBRID-PROTOCOL.md` and `results/residual-hybrid/` for the current experiment.

This is a bounded planning implementation, with independently encoded exact
baselines and reproducible experiments. It does not turn proposed reviews into
permission, replace the production database review guard, or send messages.

## Use

From `agent-ops`:

```powershell
npm run plan:residual -- --demo
node scripts/plan-residual.mjs --input workflow.json
npm test
npm run check
```

Research baselines additionally require Python and the pinned research-only
packages. Install into an isolated environment, not the production container:

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r research/residual-requirements.txt
$env:RESIDUAL_PYTHON = (Resolve-Path .venv/Scripts/python.exe).Path
npm run test:residual-solvers
node scripts/benchmark-residual.mjs --seeds 3 --repeats 3
```

The development runner also detects an ignored root `.tmp/residual-python`
directory when present. No model API, credentials, network requests or paid
services are used by planning or the experiment. Dependency installation needs
network access. Actual solver versions are recorded in the result manifest.

`POST /api/residual-plan` accepts `{ "workflow": <contract> }` behind the existing
operations authentication/origin checks. It is explicitly analysis-only: input
grant assertions are not trusted database approvals. No database writes or
dispatch occur. The interactive endpoint accepts up to 12 actions/four unknown
outcomes and uses a 20,000-work search limit. A HOLD is an explicit bounded-search
outcome, not a fabricated optimal solution. CLI/library limits are larger.

`planReviewedWorkflow` in `src/review-residual-adapter.mjs` connects an explicitly
declared contract to the existing review-renewal engine. It replaces effects
with current source effects, carries source-current approvals as advisory grant
assertions, disables stale computations and requires explicit outcome history
for consumed approvals. It cannot infer a safe workflow from draft prose.

## Contract

The authoritative schema is `src/residual-model.mjs`. Required top-level fields:

| Field | Meaning |
|---|---|
| `version`, `id`, `now` | `residual-approval/1`, workflow identifier and explicit nonnegative time |
| `authority` | Current active flag and monotonically managed epoch |
| `facts` | Declared material evidence, with missing distinct from null |
| `actions` | Exact effects, evidence keys, equality guards, AND `requires`, OR `anyOf`, nonnegative integer `uses`, goals, effort and grant |
| `resources` | Integer limits and pre-existing `used` amounts, **excluding** occurrences separately listed in history |
| `goals` | Unique identifiers and predeclared integer progress weights |
| `reviews` | Explicit permissible review groupings and modeled costs |
| `mutex` | At most one effected action in each exclusive group |
| `history` | Immutable occurrence identifiers, captured exact effects/resource amounts/goals, and confirmed/unknown/positive-no-effect status |

Use the demo generator `residualScenario(0).workflow` as a normalized example;
its human grants are synthetic fixtures, never production credentials. A grant
binds the workflow identifier, exact effect, evidence, resource-limit disclosure, branch constraints
and epoch, has a reviewer/expiry, and is single-use at dispatch.

The model allows 64 total actions, 16 review packages, eight unknown outcomes,
and at most 16 candidate actions per solved component. Computation is bounded
by an explicit work counter and cache size. Joined scopes may exceed the bound
and return HOLD. Input must retain historical action/resource/goal identifiers
even if the current action parameters changed.

Each unknown occurrence may independently have effected or not. All feasible
worlds must satisfy the continuation. Missing a provider acknowledgement or
readback never establishes positive no-effect. Unknown attempts cannot replay.
Even positive no-effect does not revive a consumed human grant.

An AND dependency requires every predecessor; `anyOf` requires at least one.
Effects are monotone in this model: no negative resource refunds, compensation
as rollback, conditional sensing policies or cycles are modeled. Independent
outcomes are a declared assumption, not inferred by an LLM.

## Algorithm and evidence

1. Validate the finite DAG, identifiers, scopes and historical occurrences.
2. Form a coupling graph: dependencies, shared resources/goals/review packages,
   exclusive groups and historical uses/goals connect their action members.
3. Project each connected component onto all its declared relevant inputs.
   Normalize irrelevant clock movement by current grant validity; a real expiry
   transition changes the cache key. Epochs and authority remain material.
4. Reuse only exact component-key matches. Recompute affected components with
   exhaustive finite action selection, an exact weighted set-cover recurrence
   for reviews and counterexample-guided refinement over unknown worlds.
5. Merge solutions in dependency order and recheck the whole continuation.
6. Return the snapshot digest, exact review disclosures, objective and pending
   reviews. The certificate establishes checked feasibility in this model;
   the `optimal` field reports solver completion, not an independently checked
   formal proof certificate of optimality.

Objective is lexicographic: maximize newly guaranteed goal weight beyond
confirmed goals; minimize modeled new review cost; then minimize effort.
Prospective reviews are assumed accepted for **planning only**. No claim about
minimum real dialogue turns or reviewer time follows.

## Conditional correctness arguments

These are mathematical arguments for the finite abstraction, accompanied by
implementation tests. They are not machine-checked proofs or a deployment audit.

**Finite robust refinement.** A restricted set of worlds provides an optimistic
bound on attainable progress/review/effort. An exact optimum for that relaxation
that also passes every modeled world is feasible for the full problem and
cannot be beaten there. Every failed candidate adds a previously absent world;
there are finitely many worlds. Search-limit exits return HOLD without claiming
optimality. The counterexample loop never lets decisions depend on a hidden
world: one action selection must pass all worlds.

**Component composition.** Every dependency and non-additive constraint is
inside one component. Shared goal coverage and review-package selection are
also inside one component; otherwise adding local optima would be unsound.
Unknown outcomes are independent, so global worlds are the product of local
worlds. Additive progress, review cost and effort therefore admit composition
of local lexicographic optima. A shared budget, group review or changed historical
resource can merge components; it cannot be treated as an irrelevant update.

**Cache validity.** A reused component has equal action declarations, material
facts, grant validity, authority, resources, goals, reviews, exclusivity and
history projection. Its finite feasibility/optimization problem is unchanged.
Checking the merged plan again detects an implementation error that escaped
this projection. Removing irrelevant facts is valid only under complete declared
dependencies. Incorrect or incomplete declarations are outside the guarantee.

**Compact robust baseline.** For nonnegative resource usage, the worst budget
case includes all unknown effects. For exclusive branches it also includes all
possible effects. For positive prerequisites and guaranteed goals, the limiting
case includes only confirmed effects. This gives an exact compact robust
encoding for this restricted model. The incremental Z3 baseline uses it, while
the independent oracle and HiGHS formulation enumerate worlds. This is an
important reason not to claim that an elaborate world planner is inherently new.

## Execution boundary

`reserveResidualAction` and `settleResidualAttempt` are pure transition helpers.
They are not attached to the live worker's external-effect path. Before dispatch
a storage adapter must atomically compare the current snapshot, recheck source
authority, consume the grant and record an unknown occurrence/reservation.
Only then may a connector send. Each next action requires a fresh plan reflecting
the updated history; a future selected predecessor is not a confirmed effect.

Settlement requires correlated authoritative provider evidence. Evidence is
returned as an audit event for an append-only storage adapter. Duplicate same
settlements are idempotent; contradictory outcomes require investigation. The
caller must authenticate evidence: a JSON `kind` label alone is not proof.

The runtime transition functions are tested with a simulated CAS adapter and
provider outcomes. This is not a PostgreSQL concurrency test for a new residual
execution protocol, and it does not prove remote exactly-once delivery. Existing
live actions continue using the existing SQL review guard and delivery controls.
No new migration or deployment configuration is required for analysis-only use.

## Baselines and interpretation

| Strategy | Implementation |
|---|---|
| `component_incremental` | Proposed component cache plus exact local CEGIS |
| `global_incremental` | Same full model and exact CEGIS, caching whole snapshots |
| `full_exact` | Full enumeration, all modeled worlds, no solution cache |
| `fixed_action` | Same safety/accounting with the first declared exclusive branch retained; restricted-policy ablation |
| `milp_full` | Independently encoded all-world SciPy/HiGHS binary optimization, three lexicographic solves |
| `z3_full` | Independently encoded compact robust Z3 Optimize, rebuilt for every snapshot |
| `z3_incremental` | Actual persistent Z3 Optimize constraints with scoped current-state parameter equalities; no component decomposition |

The methods share input information and required safety properties. Exact
methods must match progress/review/effort. Different equal-cost action choices
are allowed. The benchmark independently checks every emitted plan; small
cases additionally use exhaustive action/review/world enumeration.

Read `RESIDUAL-PROTOCOL.md` for the frozen evaluation design and
`results/residual/summary.md` / `summary.json` / `samples.csv` for actual measured
results, environment, source hashes, held-out paired timings and failures.

Literature boundaries: [ACG](https://arxiv.org/html/2609.32428v1) studies fixed-action
repair; [Matoi](https://arxiv.org/html/2610.21394v1) separates evidence, authority
and occurrence history; [Cordon](https://arxiv.org/abs/2606.17573) addresses semantic
transactions; [LIMBO](https://arxiv.org/abs/2609.29095) addresses tool-contract and
duplicate-effect limits. Workflow optimization and belief-space planning also
predate this project. These baselines are our explicit model implementations,
not faithful reproductions of those published systems. Several recent cited
works are preprints. CEGIS, hashing, decomposition, set cover and incremental
solving are prior techniques, not individually claimed inventions.

Matching exact results supports implementation correctness within tested cases.
A measured speed advantage would support a bounded engineering result. Neither
alone proves a novel research contribution or guarantees paper acceptance.
