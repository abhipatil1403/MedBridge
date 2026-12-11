# Hybrid residual planner experiment, version 3

Frozen before the final hybrid benchmark. This is a prospective extension of the
version 2 study, not a claim that old fixtures remain unseen. Old results remain
under `results/residual/`; new results go under `results/residual-hybrid/`.

Compatibility amendment before the completed run: the first v3 attempt using
Node Z3 4.15.4 aborted on a Z3 assertion during a long repeated-solve sequence.
It is discarded, not treated as timing evidence. The research binding is pinned
to stable 5.5.0, with supported thread cleanup and a forced-GC lifecycle regression.
Completed cases are now checkpointed to NDJSON so failures cannot erase the record.
The production HiGHS dependency and problem/solver-selection rules did not change.

## Changes and hypotheses

The old enumerator loses on dense graphs. The new native engine uses bounded
branch-and-bound with exact review set cover, admissible fractional resource
upper bounds and fractional effort lower bounds. Ratios use BigInt cross products
and integer outward rounding. A previous selected subset is only an incumbent:
its current feasibility and review needs must be checked again.

Routing is fixed before final measurement: components with at most eight eligible
candidates use the legacy enumerator; larger ones use compact native search.
Components with more than eight eligible candidates and at least two individually
binding resource constraints route directly to Node/WASM HiGHS. Native work-limit
exits also fall back to HiGHS. Timeouts/unavailable solvers return HOLD; neither
route approves or dispatches actions. No solver results bypass the final checker.

H1: all completed optimal solves agree on progress/review/effort with independent
Python HiGHS. H2: the hybrid fixes the old coupled 24–48 action failure. H3: the
hybrid is faster than generic optimizers on some regimes. A same-language cached
MILP or compact-global win must be reported, not treated as a failed benchmark.
No hypothesis asserts universal runtime superiority or new general optimization.

## Comparators

Ten methods: old component and monolithic CEGIS; compact global native solver
with the same bounds/incumbents/cache; component native hybrid; full adaptive
hybrid; fresh Node HiGHS; dependency-projected whole-snapshot cached Node HiGHS;
incremental Node Z3 Boolean/pseudo-Boolean encoding with exact lexicographic
binary search; independent Python HiGHS; incremental Python Z3 Optimize.

The same-language alternatives prevent Python transport or model construction
from being the only explanation for any advantage. Node HiGHS and the adaptive
fallback deliberately share their generic solver implementation. The adaptive
method cannot claim a better optimum than that backend. No official ACG/Matoi
implementation is reproduced. Existing v2 baselines/results remain available.

## Workloads and checks

Main suite: the existing 18 graph templates (six held out), 14 updates, default
two numerical seeds and two repeats. Templates, not repeats, are statistical
units. Every method receives identical input. Strategy order rotates per case.
Priming is separate; WASM/interpreter initialization is reported separately.

Scaling suite: old independent/fully coupled 8/12/16/24/32/48 action cases.
Harder dense suite: scarce budget, heterogeneous weights/costs, overlapping goals
and review groups, uncertain past effects, AND joins, and multiple binding
resources; sizes 16/32/48; seeds 101 (development) and 307 (held-out quantities).
Each trial has priming plus one material evidence update. These seed labels do
not constitute independent held-out graph families. All six dense families are
reported separately. Do not tune routing on their final measured timings.

Development correctness: 100 procedurally varied nine-action DAGs. New held-out
correctness: seeds 1001–1048, checked by independent exhaustive enumeration and
separately encoded solvers. Exact algorithms are additionally cross-checked on
the earlier scope, Unicode, uncertain-outcome and numerical edge cases.

All compiled solver budgets are 5 seconds per snapshot. Native search is limited
to 250,000 counted work units. The adaptive fallback may add native work time to
its solver deadline; report total end-to-end latency, not solver time alone.
The monolithic legacy method can return HOLD above its 16-candidate limit.

All raw baseline plans receive the same final certificate/feasibility check
inside their timed boundary. Independent oracle checks run outside timing for
every emitted plan. Objective disagreements fail the experiment; HOLDs are
coverage outcomes, never unsafe plans or successful progress. Main-suite HOLDs
are unexpected and fail the run. Dense/scaling HOLDs are reported per method.
Report solved-case medians alongside completion counts; paired speed comparisons
use only common completed cases, with their pair counts. Never compare a fast
HOLD against a completed optimum as a speed improvement.

## Claims

This tests a specific consent/history-preserving planning architecture and its
solver-selection/cache trade-offs. Branch-and-bound, fractional knapsack bounds,
set cover, CEGIS, SMT, MILP and solver portfolios are established methods. The
new code is our implementation and specialization, not evidence that we invented
these algorithms. Mathematical correctness arguments are abstraction-level
arguments, not machine-checked proofs or provider exactly-once guarantees.
