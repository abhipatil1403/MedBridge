# What the completed hybrid experiment establishes

The completed v3 run is recorded in `run-status.json`. It uses the fixed routing
policy, Node HiGHS 1.16.0, research Node Z3 binding 5.5.0, and independently encoded
Python HiGHS/Z3. The earlier Node Z3 4.15.4 assertion is documented in
`FAILED-RUN.md`; that aborted run is not timing evidence.

## Dense-workflow defect fixed in the tested cases

The old planner solved 24 of 72 dense update cases; the adaptive planner solved
all 72. It also solved every scaling case, including the fully coupled 24/32/48
action cases where the old enumerator returned HOLD. Completed optimal solves
agreed on progress, modeled review cost and effort with independent Python
HiGHS. No independent-reference gaps, objective disagreements or oracle-detected
unsafe emitted plans occurred in the completed experiment.

In the fully coupled 16-action scaling case, median latency changed from
468.403 ms (old component enumerator) to 7.760 ms (adaptive), about 60 times faster.
The same-language compact-global variant took 4.070 ms there. At 48 coupled
actions, the adaptive method completed in 14.752 ms versus the old HOLD;
cached Node MILP took 14.023 ms. These scaling points have only two repeats.

## The hybrid is not the best method everywhere

| Method | Main median / solved | Dense median / solved |
|---|---:|---:|
| Old component enumerator | 3.557 ms / 1008 | 435.351 ms / 24 |
| Compact global native search | 3.882 ms / 1008 | 9.913 ms / 72 |
| Component native hybrid | 3.839 ms / 1008 | 11.302 ms / 72 |
| Adaptive hybrid | 5.136 ms / 1008 | 14.409 ms / 72 |
| Cached Node HiGHS | 6.370 ms / 1008 | 15.403 ms / 72 |

The old dense median covers only its completed subset and cannot be compared
as an aggregate speedup against all 72 completed adaptive cases. Main-suite
adaptive latency regressed about 44% relative to the old component method
(an absolute difference of about 1.58 ms). The extra routing/revalidation layers
have a cost. Compact-global search was faster than the adaptive method on the
main and dense aggregate medians. Across all 48 fully completed comparison
groups, the median adaptive/compact-global group ratio was 1.326.

The adaptive/cached-Node-MILP paired group-median ratio was 0.906, with 48 common
completed groups, but this small local difference does not establish general
superiority or statistical significance. Some important cases favor cached MILP:
the 48-action multiple-resource group took 42.730 ms adaptively versus 34.663 ms
with cached Node HiGHS. General-purpose optimizers matched solution quality.

Node Z3 PB completed 36/72 dense updates and Python Z3 Optimize completed 32/72
within the declared five-second budget. Their solved-subset medians must not be
treated as a full-coverage comparison. Node Z3 timings include many JS/WASM SAT
calls; they are not evidence that its underlying search algorithm alone is slow.

## Targeted fallback regression

`fallback-regression.json` separately checks the known development counterexample
that motivated fallback: 48 actions, multiple resources, seed 1, normal native
work limit of 250,000. Compact-global native search returned HOLD in all three
fresh attempts. Adaptive HiGHS fallback and generic Node HiGHS solved all three
with the independent reference optimum (progress 173, review cost 0, effort 35).
Seeds 101 and 307 are quantity controls and are also retained.

This supplement is a targeted development regression, not new held-out evidence.
Its cold/fresh diagnostic times are not comparable with the main warm-update
medians. Raw Node MILP in this small supplement is checked by the independent
oracle outside its timer; the main study gives raw baselines the common
certificate checker inside timing. The supplement supports fallback coverage,
not a speed-superiority claim over that same MILP solver.

## What we can claim

We implemented a domain-independent approval-preserving residual planning model,
specialized compact exact search, dependency-local reuse, revalidated incumbent
handling, and a checked solver fallback. The implementation fixes our earlier
dense-workflow limitation and is backed by independently checked experiments.

The defensible research framing is a **specialized architecture and comparative
systems evaluation**, with explicit assumptions and measured trade-offs. The
results do not establish a new general optimization technique, universal
superiority, or publication-ready algorithmic novelty. In particular, the
compact-global ablation beating the full hybrid argues against presenting
hybrid selection itself as the demonstrated innovation. The generic cached MILP
baseline is also a strong practical alternative.

No clinical benefit, real human review time reduction, remote exactly-once
execution or autonomous authority is demonstrated. The service remains
analysis-only and live dispatch retains its existing database review guard.

Final verification: 80 agent-operations tests, 181 independent solver cases and
64 worker/finalizer lifecycle cases passed. The dense API fallback is tested as
analysis-only without database writes. Syntax/whitespace checks passed; current
benchmark source hashes match the saved manifest, and all 12,720 checkpoint
records belong to the completed run. The dense CLI demonstration also succeeds.

See `../../RESEARCH-CLAIMS.md` for prior-work boundaries and a supervisor-facing
contribution statement. All timings are local synthetic measurements; seeds,
repeats and domain labels are not independent real-world workflow datasets.
