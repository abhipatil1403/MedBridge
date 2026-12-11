# Algorithmic novelty decision before further implementation

Date: 11 December 2026. Research/documentation only. No new algorithm, benchmark runner, application code, migration or deployment has been implemented in this stage. No empirical improvement is reported.

Follow-up: [the concrete implicit-update construction](IMPLICIT-POLICY-UPDATE-CONSTRUCTION.md) now specifies a restricted compiler and proofs. It also corrects the implicit-versus-Minimax distinction and disproves the proposed active-cache information-loss gap under fixed deterministic one-shot observations. The construction does not clear the novelty requirement.

## Decision

**The requirement for a demonstrably original algorithm remains unmet.** The current Residual Approval Planner is an authored implementation; [JRC is a standard disjunctive/certificate specialization](JRC-NOVELTY-AUDIT.md). Additional targeted literature checking also rules out several tempting replacements. Do not give another established construction a new acronym and present it as the invention.

The review found a concrete close baseline that earlier proposals did not adequately emphasize: **Minimax Lifelong Planning A*** already handles incremental nondeterministic replanning. Therefore recovery-policy caching plus affected-branch recomputation is not, by itself, a new algorithm.

This is a negative novelty assessment for the constructions considered, not a proof that no original research on the pipeline is possible. A genuinely new algorithm needs a specific construction and a mathematical or computational advance beyond these methods. That has not yet been delivered.

## Directions checked and rejected as sufficient novelty

| Direction | Primary prior work | Decision |
|---|---|---|
| Joint query/permission resolver cuts | [DRD](https://publications.ri.cmu.edu/storage/publications/pub_files/2014/4/javdani14hec_extended.pdf), disjunctive programming, and the explicit [JRC reduction](JRC-NOVELTY-AUDIT.md) | Existing certificate/disjunction machinery. Reject current novelty claim. |
| Remove equivalent observation/action orderings | [Lomuscio, Penczek and Qu, temporal-epistemic partial-order reduction](https://www.doc.ic.ac.uk/~alessio/papers/08/MOCHART-AL%2B.pdf); [Giro, D'Argenio and Ferrer Fioriti, probabilistic POR with partial-information schedulers](https://cs.famaf.unc.edu.ar/~dargenio/sites/default/files/pdf/papers/paper-14.pdf) | Observation-sensitive reduction is established. A new grant-aware independence predicate alone is not yet a demonstrated algorithmic advance. |
| Relax nonanticipativity and add penalties | [Haugh and Ruiz Lacedelli, Information Relaxation Bounds for POMDPs](https://martin-haugh.github.io/files/Research/POMDP_IR_March_2019.pdf) | Existing information-relaxation framework. A workflow application does not make the duality principle ours. |
| Reuse previous search after edits | [Koenig, Likhachev and Furcy, LPA*, 2004](https://doi.org/10.1016/j.artint.2003.12.001); [Likhachev and Koenig, generalized LPA* and Minimax LPA*, ICAPS 2005](https://cdn.aaai.org/ICAPS/2005/ICAPS05-011.pdf) | Explicitly includes nondeterministic replanning. Reject generic incremental-policy-repair novelty. |
| Reuse sampled belief-space trajectories | [Novitsky, Barenboim and Indelman, Previous Knowledge Utilization in Online Anytime Belief Space Planning, RA-L 2025](https://anpl-technion.github.io/Publications/Novitsky25ral.pdf) | Previous planning information is already reused in belief-space MCTS. An exact method would differ in guarantees, but exactness alone is not proof of a new algorithm. |
| Dependency traces and selective recomputation | [Acar, Self-Adjusting Computation, 2005](https://www.cs.cmu.edu/~rwh/students/acar.pdf) | Dynamic dependence graphs, memoization and change propagation are established. A versioned cache is insufficient novelty. |

Scope differences matter, but they are not novelty proofs. For example, Minimax LPA* does not automatically supply a complete compiler from consent edits to a changed implicit belief graph. Conversely, that missing compiler is not evidence that the compiler would require a new algorithm rather than standard incremental grounding or abstraction techniques.

## A precise remaining research target, not a certified new method

Study **edit-driven exact repair of an implicit approval-and-recovery policy model**. The unresolved part would be constructing and certifying the model update, rather than inventing another search engine.

Inputs would be:

- a finite symbolic workflow with exact-scope approvals, consumed grants and durable unresolved occurrences;
- a sufficient observable history/state, including protocol order where relevant;
- an already verified optimal contingent policy and its proof/search artifact;
- a typed contract/evidence edit, such as recipient change, revoked grant or new authoritative receipt.

The desired output is either a soundly retained optimal policy or a repaired optimal policy with a complete certificate. Unknown external effects cannot be silently reclassified to make an update easier.

The candidate construction would have to do more than cache current actions:

1. Compile the edit into every potentially changed action guard, outcome partition, terminal feasibility predicate and shared-resource dependency, including previously disabled alternatives and negative queries.
2. Identify which old policy upper-bound witnesses and challenger lower-bound proofs remain valid. Feasibility and optimality have different dependencies.
3. Repair the induced implicit belief transitions without merging histories that require different observation-based decisions.
4. Feed the correctly updated model into an existing exact incremental minimax search and check its resulting certificate independently.

At present, steps 1-3 are a **research specification**, not an established original algorithm. There is no proved efficient edit compiler yet, and no claim that the above construction is absent from all incremental planning/verification literature. Do not implement it as a new invention on the strength of this specification alone.

## Known correctness kernel: useful, but not original

Let Pi(M) be the successful policies for finite model M and J_M(pi) their worst-case declared cost. Let pi* be optimal in the old model.

If an edit only restricts the successful policy set, Pi(M') is contained in Pi(M), preserves costs of retained policies, and pi* remains feasible, then pi* remains optimal. Every surviving competitor previously cost at least J_M(pi*), and its cost is unchanged. This elementary restriction argument is a reuse baseline, not a novel theorem.

For a general edit, suppose an independently validated surviving policy pi gives upper bound U=J_M'(pi), and a sound proof gives lower bound L<=OPT(M'). If U=L, pi is optimal; if U-L<=epsilon, it is epsilon-optimal in the declared additive units. This sandwich certificate is standard optimization logic.

The difficult unresolved requirement is **update completeness**: can a compact edit compiler prove that no newly enabled, newly distinguishable or newly cheaper alternative invalidates L? Merely checking that the selected policy is still safe cannot answer that question. Any claimed advance must be in a new representation/algorithm and its analysis for this requirement, beyond existing incremental search and dependency maintenance.

No general bound proportional only to the number of edited input fields should be promised. A single shared-budget or observation edit can change the whole policy. Report worst-case global repair and first-solve/preprocessing costs, not just favorable local updates.

## Mandatory proof gates before code

1. Give executable mathematical definitions of the symbolic update representation and algorithm; prose pipeline boxes are insufficient.
2. Prove that the updated implicit model is behaviorally equivalent, for legal observation-based policies and costs, to compiling the edited workflow from scratch.
3. Prove preservation of grant consumption, response branches, history sufficiency and shared-resource constraints. Include a counterexample to any discarded precondition.
4. Prove validity of every reused lower bound and upper witness after each edit type. A proof that only the incumbent stays feasible is insufficient.
5. Derive a nontrivial complexity/representation result that does not hide exponentially large preprocessing or an NP-hard oracle.
6. Compare that construction explicitly with Minimax LPA*, incremental grounding/abstraction and self-adjusting computation. If it is just their direct instantiation, withdraw the algorithmic novelty claim.

These are outstanding obligations, not completed proofs. Do not say that this document provides a verified original method.

## Strong algorithm-level baselines

Use exactly the same finite semantics, response branches, target and cost objective. Strong comparators must include:

- independent exhaustive policy enumeration on small models;
- exact from-scratch belief-state dynamic programming/AND-OR search;
- Minimax LPA* on a correctly compiled explicit reachable graph, charging graph construction;
- warm-start scenario-tree MILP with nonanticipativity, not a static action-subset optimizer;
- generic dependency-driven change propagation on the same symbolic compiler;
- whole-contract memoization, policy-feasibility-only reuse, and the standard restriction/sandwich rules above;
- the eventual proposed method with its new component disabled, using identical search, branching and caches.

IR-PFT or other sampling-based POMDP methods are complementary approximate comparators only where the probability model and objective match. Expected-cost and worst-case objectives cannot be compared as though they were identical.

The existing residual planner is a product reference; it is not an exact baseline for the new adaptive-policy task. If two exact methods complete the same instance, they should agree on optimal cost. A claimed better optimum requires investigating a bug or differing semantics.

## Before/after measurements

Freeze update streams before tuning, including recipient edits, denials, irrelevant changes, observation splits, pending-effect confirmations and globally coupled budget changes. Hold out entire workflow/edit families.

| Question | Required metric |
|---|---|
| Is the algorithm correct? | Optimum agreement, unsafe policy count, missed feasible branch count, invalid reused certificate count, and independent checking of every emitted policy. |
| Does it improve computation? | Total first-solve and per-update latency, p50/p95, solve coverage at a fixed deadline, peak memory, rebuilt belief nodes, rechecked proof nodes, solver calls, and certificate-check time. |
| Does it reduce interaction cost? | Worst-case modeled approval/verification cost versus a matched static/restricted policy. Equal-optimum exact solvers are not expected to improve this objective over each other. |
| Does the product improve? | Safe completion, unauthorized/duplicate effects, approval requests, verification calls, end-to-end latency and total tokens in a closed-loop sandbox. |

Use paired comparisons over the same workflow/update stream. Include all graph construction, update classification, cache validation, solver fallback and certificate verification inside time and memory accounting. Handle timeouts without solved-only aggregate speedups. Treat repeated timings as noise measurements, not new independent workflows.

The separate [pipeline protocol](PIPELINE-COMPARISON-PROTOCOL.md) defines unchanged AgentDojo comparisons and a labeled MedBridge recovery extension. Public defense scores establish pipeline behavior, not the novelty of a policy-update algorithm. Keep algorithm efficiency, policy quality and product safety as separate claims.

## Supervisor-facing statement

> Our review has not yet established an original algorithm. It ruled out JRC and several obvious alternatives, including generic incremental minimax replanning. A remaining research question is whether an implicit consent-and-recovery policy model can be updated with a compact, complete optimality proof after semantic contract edits. We have specified the required correctness result, closest baselines and measurements, but we have not solved that question or implemented a claimed invention.

An honest negative novelty assessment is preferable to another premature algorithm name. Continue theoretical work only if this precise question is acceptable; otherwise broaden the research problem rather than coding an unsupported novelty claim.
