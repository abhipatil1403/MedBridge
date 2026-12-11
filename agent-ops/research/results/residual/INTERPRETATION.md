# What the final experiment establishes

The final `residual-experiment/2` run used the workflow-bound approval digests,
matched cache projections and UTF-8/canonical JSON bridge. Verification commands
were not run concurrently with these final timings. The retained exploratory
summary is not the evidence for the numbers below.

## Main bounded-model result

18 distinct graph templates, six held out, three numerical seeds, three repeats
and 14 updates produced 2,268 update samples per strategy. Seeds and repeats are
not extra independent workflow structures. Six exact implementations agreed on
every objective triple: aggregate progress 22,572, review cost 5,211 and effort
11,232. No oracle-detected unsafe plan, exact-objective disagreement or HOLD
occurred in the main suite.

| Implementation | Median update time | p95 |
|---|---:|---:|
| Component incremental planner | 2.826 ms | 8.592 ms |
| Monolithic incremental JavaScript | 6.449 ms | 25.734 ms |
| Full exact JavaScript | 7.754 ms | 28.963 ms |
| HiGHS MILP | 8.660 ms | 16.967 ms |
| Fresh Z3 Optimize | 22.839 ms | 42.266 ms |
| Incremental Z3 Optimize | 11.399 ms | 26.461 ms |

The component/incremental-Z3 paired template-median ratio is 0.249 overall and
0.274 on held-out templates. This supports a local end-to-end speed benefit for
these small templates. Python transport is included; worker-only timings are
also recorded. This is not a language-independent computational complexity
result. The absolute difference is milliseconds, not measured human time saved.

Review cost is lower than the restricted fixed-branch adapter (5,535 versus
5,211, about 5.85%), at equal progress and slightly greater effort because review
cost precedes effort in the objective. Every strong alternative optimizer also
achieves 5,211. There is no review-quality or review-count advantage over those
strong optimizers.

## Counterexamples to universal superiority

On a fully coupled 12-action workload, component planning took 22.161 ms versus
9.992 ms for incremental Z3. At 16 coupled actions it took 396.750 ms versus
10.826 ms. At 24, 32 and 48 coupled actions it returned HOLD at its declared
enumeration bound; Z3 found an optimal plan in every case. A fast HOLD is not an
improvement. With independent groups of four, the component method continued
to produce plans through 48 actions (9.453 ms versus Z3's 30.507 ms at 48).

The benefit depends on decomposability. The current enumerator is the wrong
general-purpose choice for dense or larger coupled problems.

## Verification and scope

- `npm test`: 68 tests passed, including existing agent-operations regressions,
  advisory API behavior, review-engine bridge, stale/foreign grants, unknown
  outcomes, dispatch ordering, positive no-effect and simulated CAS conflicts.
- `npm run test:residual-solvers`: 112 cases passed against the independent
  finite oracle, HiGHS and Z3, including multi-unknown outcomes, punctuation in
  identifiers, foreign workflow scopes, decimal values and Unicode evidence.
- Syntax checks and whitespace checks passed. No new PostgreSQL execution
  protocol, real-provider atomicity or production concurrency proof is claimed.

The implemented API/CLI is analysis-only. Pure reservation/settlement helpers
require an atomic storage adapter and authenticated provider evidence before
they could be used for external effects. Existing live dispatch continues to
use the original database review guard. No migration is required for planning.

## Honest research conclusion

This is a working bounded planning artifact with matched strong baselines and
reproducible positive and negative results. It establishes an engineering
performance trade-off in the tested model. It does **not** establish a new
general synthesis algorithm, a universally superior architecture, clinical
benefit, minimum real human review time or publication-ready novelty. Caching,
decomposition, CEGIS, set cover and incremental solving are existing methods.
The formal arguments in the guide are conditional abstraction-level arguments,
not machine-checked proofs over the deployed system.

Raw samples, source hashes, solver/environment versions, mutation summaries,
paired template results and all stress outcomes are in `summary.json` and
`samples.csv`; do not substitute the exploratory summary for the final run.
