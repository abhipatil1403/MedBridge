# Residual planner experiment

Synthetic bounded-model evidence only. Exact strategies must tie on objectives. Timing superiority does not establish research novelty.

3 seeds × 3 repeats × 18 graph templates × 14 updates. Six held-out templates. Initial priming is separate in samples.csv. Python startup: 2635.760 ms.

| Strategy | Progress | Review cost | Effort | HOLDs | Unsafe plans | Median ms | p95 ms |
|---|---:|---:|---:|---:|---:|---:|---:|
| component_incremental | 22572 | 5211 | 11232 | 0 | 0 | 2.826 | 8.592 |
| global_incremental | 22572 | 5211 | 11232 | 0 | 0 | 6.449 | 25.734 |
| full_exact | 22572 | 5211 | 11232 | 0 | 0 | 7.754 | 28.963 |
| fixed_action | 22572 | 5535 | 11070 | 0 | 0 | 6.203 | 20.296 |
| milp_full | 22572 | 5211 | 11232 | 0 | 0 | 8.660 | 16.967 |
| z3_full | 22572 | 5211 | 11232 | 0 | 0 | 22.839 | 42.266 |
| z3_incremental | 22572 | 5211 | 11232 | 0 | 0 | 11.399 | 26.461 |

Correctness checks: passed. Component/Z3 incremental paired template-median latency ratio: 0.249; held-out ratio: 0.274 (below 1 favors components).

## Scaling stress (updates only)

| Actions | Coupled | Component status | Component median ms | Z3 status | Z3 median ms |
|---|---|---|---:|---|---:|
| 8 | false | planned | 3.085 | planned | 12.737 |
| 8 | true | planned | 3.965 | planned | 6.767 |
| 12 | false | planned | 3.389 | planned | 11.989 |
| 12 | true | planned | 22.161 | planned | 9.992 |
| 16 | false | planned | 3.458 | planned | 11.309 |
| 16 | true | planned | 396.750 | planned | 10.826 |
| 24 | false | planned | 5.215 | planned | 15.782 |
| 24 | true | hold | 3.197 | planned | 15.019 |
| 32 | false | planned | 6.472 | planned | 19.736 |
| 32 | true | hold | 3.443 | planned | 18.533 |
| 48 | false | planned | 9.453 | planned | 30.507 |
| 48 | true | hold | 8.855 | planned | 44.060 |

HOLD is a search-limit outcome, not successful progress. Do not interpret a fast HOLD as a speed improvement.

These are local wall-clock measurements, including Python transport. Worker-only timings, paired template results, versions, source hashes and failures are in summary.json. No official ACG/Matoi reproduction, production trial or proof of publication novelty is claimed.
