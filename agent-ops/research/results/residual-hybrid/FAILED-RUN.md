# Discarded first v3 attempt

Command: `node scripts/benchmark-residual-hybrid.mjs --seeds 2 --repeats 2`.
The Node Z3 4.15.4 research baseline aborted after the main templates and the
scarce-budget dense cases, while requesting a model:

```text
ASSERTION VIOLATION
File: ../src/ast/for_each_expr.h
Line: 100
UNEXPECTED CODE WAS REACHED.
Z3 4.15.4.0
Error: unreachable
  at SolverImpl.model
  at ProgramPB.solve
```

Exit code was 1. No final timing summary was produced and its timings are not
used as evidence. The production hybrid uses Node HiGHS and did not cause this
assertion. This observation alone is not a root-cause proof about Z3.

The research-only binding was updated to pinned stable 5.5.0. A separate 64-case
forced-GC/worker lifecycle regression and the independent solver checks must
pass before the completed benchmark is accepted. Future runs checkpoint finished
cases to `samples.ndjson` and publish `run-status.json` so failures stay visible.
