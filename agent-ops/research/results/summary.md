# Synthetic review renewal benchmark

Synthetic single-change fixtures; domain labels share one graph, not independent real datasets. No human-time, clinical, API-cost or production claims.

Every strategy uses the same idealized fresh reference commit guard. invalidCommits=0 is by construction, not an empirical database concurrency result.

| Strategy | Renewals | Rebuilds | Unnecessary renewals | Stale attempts blocked |
|---|---:|---:|---:|---:|
| full_rebuild | 7200 | 7200 | 3000 | 0 |
| record_cached | 7200 | 720 | 3000 | 0 |
| dependency_cached | 4200 | 840 | 0 | 0 |
| local_only_ablation | 3480 | 840 | 0 | 720 |
| ttl_only | 600 | 0 | 0 | 3600 |
| proposed | 4200 | 840 | 0 | 0 |

Dependency-cached is a strong comparator. A tie is evidence against a claimed algorithmic advantage. These synthetic results do not establish publication novelty. See REVIEW-RENEWAL.md for assumptions and limitations.
