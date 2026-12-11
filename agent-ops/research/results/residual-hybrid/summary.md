# Hybrid residual planner experiment

Bounded synthetic evidence; no claim of a new general optimization algorithm or universal superiority.

Protocol v3. 2 seeds, 2 repeats. Initial priming is separate. Shared solver/WASM setup: 3625.385 ms. All external solver budgets: 5000 ms.

## main

| Method | Solved/cases | HOLD | Median solved ms | p95 solved ms |
|---|---:|---:|---:|---:|
| component_incremental | 1008/1008 | 0 | 3.557 | 9.583 |
| global_incremental | 1008/1008 | 0 | 7.470 | 26.932 |
| compact_global | 1008/1008 | 0 | 3.882 | 7.280 |
| hybrid_incremental | 1008/1008 | 0 | 3.839 | 7.678 |
| hybrid_adaptive | 1008/1008 | 0 | 5.136 | 10.407 |
| node_milp_full | 1008/1008 | 0 | 6.796 | 11.513 |
| node_milp_cached | 1008/1008 | 0 | 6.370 | 11.501 |
| node_pb_incremental | 1008/1008 | 0 | 212.391 | 244.358 |
| milp_full | 1008/1008 | 0 | 12.451 | 22.493 |
| z3_incremental | 1008/1008 | 0 | 16.285 | 30.401 |

## scaling

| Method | Solved/cases | HOLD | Median solved ms | p95 solved ms |
|---|---:|---:|---:|---:|
| component_incremental | 18/24 | 6 | 6.645 | 568.755 |
| global_incremental | 12/24 | 12 | 34.484 | 599.475 |
| compact_global | 24/24 | 0 | 6.524 | 23.838 |
| hybrid_incremental | 24/24 | 0 | 7.044 | 18.184 |
| hybrid_adaptive | 24/24 | 0 | 8.351 | 22.028 |
| node_milp_full | 24/24 | 0 | 9.305 | 21.309 |
| node_milp_cached | 24/24 | 0 | 9.726 | 20.720 |
| node_pb_incremental | 24/24 | 0 | 197.308 | 270.694 |
| milp_full | 24/24 | 0 | 14.273 | 29.687 |
| z3_incremental | 24/24 | 0 | 22.653 | 54.796 |

## dense

| Method | Solved/cases | HOLD | Median solved ms | p95 solved ms |
|---|---:|---:|---:|---:|
| component_incremental | 24/72 | 48 | 435.351 | 540.566 |
| global_incremental | 24/72 | 48 | 458.215 | 672.768 |
| compact_global | 72/72 | 0 | 9.913 | 36.172 |
| hybrid_incremental | 72/72 | 0 | 11.302 | 35.004 |
| hybrid_adaptive | 72/72 | 0 | 14.409 | 40.785 |
| node_milp_full | 72/72 | 0 | 16.455 | 57.881 |
| node_milp_cached | 72/72 | 0 | 15.403 | 51.789 |
| node_pb_incremental | 36/72 | 36 | 277.353 | 3170.570 |
| milp_full | 72/72 | 0 | 20.821 | 43.126 |
| z3_incremental | 32/72 | 40 | 47.368 | 269.933 |

## Coupled scaling updates

| Actions | Legacy status / ms | Adaptive status / ms | Cached Node MILP status / ms | Node PB status / ms |
|---|---|---|---|---|
| 8 | 2/2 / 6.124 | 2/2 / 7.045 | 2/2 / 4.642 | 2/2 / 163.487 |
| 12 | 2/2 / 30.558 | 2/2 / 6.190 | 2/2 / 5.927 | 2/2 / 153.243 |
| 16 | 2/2 / 468.403 | 2/2 / 7.760 | 2/2 / 12.842 | 2/2 / 198.886 |
| 24 | 0/2 / — | 2/2 / 14.168 | 2/2 / 10.800 | 2/2 / 176.443 |
| 32 | 0/2 / — | 2/2 / 15.904 | 2/2 / 13.199 | 2/2 / 264.470 |
| 48 | 0/2 / — | 2/2 / 14.752 | 2/2 / 14.023 | 2/2 / 271.015 |

Correctness disagreements/unsafe outputs: 0. Unresolved independent references: 0.

Medians cover solved cases only. Different completion sets are not comparable aggregate speed claims. Per-family results, common-completion group ratios, routes, raw samples, environment and source hashes are saved. The adaptive method shares its fallback with the Node MILP baseline and cannot claim a better optimum than that solver.
