# Hybrid residual approval planning

The default authenticated planning endpoint and CLI now use a hybrid facade.
The interface remains analysis-only: no proposed review becomes approval and
existing live dispatch still requires the original database guard. No database
migration is required for this change.

## Implemented paths

1. Reuse unchanged dependency-projected components.
2. For up to eight eligible candidates, use the original finite enumerator.
3. For larger components, use native compact branch-and-bound, with resource
   relaxation bounds, exact review set cover and revalidated incumbent subsets.
4. For larger components with multiple binding resources, or after the native
   work limit, use Node/WASM HiGHS. Every completed solver result is checked again
   over all modeled unknown outcomes before receiving a feasibility certificate.

This removes the legacy 16-candidate enumeration ceiling from the dense path.
The declared whole-model limit is still 64 actions/eight unknown outcomes.
Native search remains bounded; HiGHS has a configurable 5-second deadline.
Neither a timeout nor a missing solver produces an unchecked plan.

The runtime dependency is pinned `highs@1.16.0` (WASM; no Python service/native
addon). `z3-solver@5.5.0` is a development dependency for a same-language strong
baseline. Ordinary API/CLI usage does not import or initialize Z3. HiGHS is lazy:
small native-only requests do not initialize its WASM engine.

`HybridResidualPlanner.plan()` is asynchronous. The existing synchronous
`ResidualPlanner.plan()` remains available and defaults to native hybrid search.
Its explicit `component_incremental` strategy preserves the old implementation.
`compact_global` uses the exact same compact bounds/incumbents but one whole
workflow cache, providing a strong ablation of decomposition and selection.

## Bounds and correctness scope

For this monotone model, possible historical effects consume capacity and
exclusive-branch slots; only confirmed effects satisfy prerequisites or count
as already guaranteed goals. The compact engine uses these exact extrema.

For each resource, relaxing other constraints yields a fractional-knapsack upper
bound on remaining progress. Repeated credit for overlapping goals is an
optimistic relaxation. The minimum of these resource bounds and the distinct-goal
bound remains admissible. A fractional minimum-effort relaxation supplies a lower
bound for the final lexicographic objective. Review costs come from exact weighted
set cover on the currently required review set and cannot decrease as that set
grows. These bounds permit pruning only when no lexicographically better result
is possible. BigInt ratio comparisons and outward integer rounding avoid using
floating-point underestimates as proofs.

A previous action subset is not a reusable authorization. It is checked against
current scope, guards, history, constraints and review availability before it can
seed search. Revoked, consumed, expired and changed approvals remain invalid.
The final full-model checker is unchanged and certificates bind the current
snapshot. HiGHS optimality is solver-reported under its numerical model, not an
independently verified mathematical proof of optimality; small exhaustive cases
and separate solver implementations check the implementation.

These are problem-specific correctness arguments using established techniques.
They are not claims that we invented branch-and-bound, fractional knapsack,
MILP, SMT, caching or solver portfolios.

## Reproduce

From `agent-ops`, install dependencies using the lockfile (`npm ci`).

```powershell
node scripts/plan-residual.mjs --demo
node scripts/plan-residual.mjs --demo-dense
npm test
npm run check
```

For independent Python baselines, follow the isolated environment setup in
`RESIDUAL-PLANNER.md`, then:

```powershell
npm run test:residual-solvers
node scripts/benchmark-residual-hybrid.mjs --seeds 2 --repeats 2
```

The benchmark records same-language fresh/cached HiGHS and incremental Node Z3
pseudo-Boolean solving, the same native solver without decomposition, old CEGIS
methods, and independently encoded Python HiGHS/Z3. The generic Node HiGHS solver
is also our fallback; a fallback win is not an advantage over that same solver.
Its original Optimize encoding is retained in the research Node SMT module;
the stronger PB encoding is used in the final comparison. All solve statuses,
timeouts and negative results must remain visible.

The completed result interpretation is in `results/residual-hybrid/INTERPRETATION.md`.
It reports the dense coverage improvement, small-case latency regression, and
cases where compact global search or cached MILP beats the full hybrid. The
known development fallback counterexample is a separately labeled regression,
not a replacement for the primary study. The research contribution/novelty
boundary is documented in `RESEARCH-CLAIMS.md`.

See `HYBRID-PROTOCOL.md` for the prospective evaluation rules. New raw results
and source hashes are under `results/residual-hybrid/`. Version 2 reports remain
historical evidence under `results/residual/`, not measurements of current code.

Production audit: the new solver dependencies add no high-severity finding in
the checked lockfile. Four moderate advisories remain in the pre-existing
Cheerio/CSS selector chain. No breaking automatic dependency fix was applied.

Documentation of the solver bindings: [HiGHS JavaScript](https://github.com/ERGO-Code/highs-js)
and [Z3 JavaScript](https://github.com/Z3Prover/z3/tree/master/src/api/js).
