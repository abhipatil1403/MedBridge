# Bundled quote comparison and grouped clarification: algorithm audit

Date: 11 December 2026. Theory and literature review only. No application code, experiments, migrations or deployment changed.

## 1. Research decision

**This investigation has not established a genuinely new algorithm.** It establishes a precise problem, several useful guarantees and counterexamples, and a substantially stronger novelty test than the previous product screen. Do not represent the candidate below as a cleared original contribution or start implementation on that premise.

The problem is worthwhile: compare patient-specific quotes for the SAME declared requirements, preserving conditional inclusions and caps, and minimize the effort needed to clarify a cost recommendation. However:

- Unknown bundled costs overlap with set selection under explorable uncertainty.
- Stopping when one recommendation is safe overlaps with decision region determination (DRD).
- A shared provider setup cost is already a conditional test cost; it is not new, including in work from 1995.
- A setup cost per contact session overlaps with buy-in-bulk and batch active learning.
- Exact adaptive optimization is a decision-tree/Bellman search; calling it a new planner would repeat the previous novelty problem.

An original specialized algorithm could still exist. Its contribution must be a new structural result or provably better algorithm on a carefully specified subclass, rather than a combination of these established ingredients. Lack of a paper using hospital terminology is not evidence of novelty.

## 2. Closest prior work and the exact overlap

| Primary source | Relevant result/model | What it prevents us claiming |
|---|---|---|
| [Turney, Cost-Sensitive Classification: Empirical Evaluation of a Hybrid Genetic Decision Tree Induction Algorithm, JAIR 1995](https://www.cs.cmu.edu/afs/cs/project/jair/pub/volume2/turney95a.pdf), Section 2 | Tests can share a common cost charged only for the first test in the group; also discusses delayed results. | First-provider-contact setup charges and conditional test costs are not a new abstraction. This does not mean ICET solves our minimax quote problem optimally. |
| [Yang and Carbonell, Buy-in-Bulk Active Learning, NeurIPS 2013](https://www.cs.cmu.edu/~jgc/publication/Buy-in-bulk-active-learning.pdf) | Batch label acquisition with sublinear costs, including setup plus per-question costs; studies label/round/cost tradeoffs. | Batching questions to amortize provider contact cost is not new. Its statistical learning objective is different from our robust recommendation objective. |
| [Javdani et al., Near Optimal Bayesian Active Learning for Decision Making, AISTATS 2014](https://proceedings.mlr.press/v33/javdani14.html) | Overlapping acceptable decision regions; HEC stops once all consistent hypotheses belong to one region, rather than identifying the exact hypothesis. | Decision-directed clarification and overlapping safe recommendations are existing abstractions. Its Bayesian bounds cannot silently be transferred to our worst-case, state-dependent cost model. |
| [Megow and Schloeter, Set Selection under Explorable Stochastic Uncertainty via Covering Techniques, IPCO 2023](https://arxiv.org/abs/2211.01097) | Query uncertain element values to identify a minimum-total-value set; covering techniques. | Additive uncertain line items and sets of included services already have a strong algorithmic precedent. Nonlinear conditional bundles are not identical to additive MinSet, but that distinction alone supplies no new algorithm. |
| [Chen, Goerigk and Poss, The robust selection problem with information discovery, 2025 preprint](https://arxiv.org/html/2501.02510v1) | Select which parameters to discover before robust selection; budgeted uncertainty, objective/constraint variants, hardness and tractable special cases. | Robust selection after information acquisition is established. Their particular staged model is not an arbitrary adaptive conversation. |
| [Round-Competitive Algorithms for Uncertainty Problems with Parallel Queries](https://link.springer.com/article/10.1007/s00453-022-01035-6) | Parallel querying and round-competitive explorable-uncertainty algorithms. | Parallel clarification, witness sets and round minimization cannot be claimed as new in isolation. |

Also check [stochastic Boolean function evaluation and stochastic submodular cover](https://arxiv.org/abs/1303.0726) before claiming novelty from AND/OR bundle dependencies. A conditional bundle can encode such functions. A proof that our particular objective is not submodular does not establish that existing non-greedy methods cannot handle it.

This is a targeted comparison, not an exhaustive priority search. Publication dates come from the papers, not search-engine crawl dates. No assertion of universal novelty follows from these searches.

## 3. Formal problem, including two distinct cost models

Fix clinically eligible providers H and a clinician/patient-declared requirement vector d. The algorithm does not choose clinical requirements or eligibility.

A supported completion z specifies unresolved quote facts. For example, a stay cap, implant allowance, package membership, applicable surcharge or a conditional exclusion. A finite model has completion set Z. General interval models require separate optimization oracles; finite scenario guarantees cover an interval model only if the representation is proved exact.

Let C_h(d,z) be provider h's total for the same d, including each payable item exactly once. Conditional bundle factors may depend jointly on multiple facts. Preserve their dependence; replacing them with unrelated marginal intervals can invent impossible combinations. Unknown monetary terms without supported finite bounds can make regret unbounded. Do not invent bounds to obtain a recommendation.

A question q has a deterministic authoritative answer a_q(z). A transcript leaves a nonempty version space V subset of Z. A contradiction that makes V empty is a data-reconciliation error, not a certificate. Different providers' statements about the same fact require an explicit conflict policy.

Distinguish these costs:

1. **Persistent activation:** a provider's setup charge s_g is paid once across the whole conversation. Querying S costs sum(q in S) c_q + sum(g touched by S) s_g. Future incremental cost depends on which groups were already activated.
2. **Per-contact setup:** a new session with provider g incurs s_g every time. A batch B to g costs s_g + sum(q in B) c_q. Results arrive together; the batch cannot adapt internally to answers that have not arrived.

These are different optimization problems. Batch enumeration alone does not fix the difference. A theorem under persistent activation is not a theorem about repeated contact sessions. Human time, elapsed reply delay and money should be reported separately unless a conversion is declared in advance.

Define R_h(V) = max(z in V) [C_h(d,z) - min(j in H) C_j(d,z)]. At tolerance epsilon >= 0, stopping is permitted only if some h has R_h(V) <= epsilon. Ties are acceptable. A total ranking of every provider is not required.

Assumptions for the finite exact results: truthful deterministic responses, fixed d/eligibility, fixed finite Z, nonnegative specified query costs, and a finite list of one-shot questions. Response refusals or revisions need an expanded model. Do not treat the assumptions as facts about real hospital communication.

## 4. Proved guarantees, with novelty labels

### Proposition A: sound stopping (standard robust decision rule)

If the true completion z* remains in V and R_h(V) <= epsilon, then C_h(d,z*) <= min_j C_j(d,z*) + epsilon.

Proof: the actual excess cost is one of the quantities bounded by the maximum defining R_h. This is conditional on correct scope normalization and model coverage; it is not a clinical guarantee or a guarantee under an incorrect quote parser.

Also R_h(V') <= R_h(V) for V' subset V, for every fixed h. Learning supported facts cannot worsen that fixed recommendation's worst-case regret. This does not imply that every question reduces regret strictly.

### Proposition B: exact reduction to overlapping decision regions (prior-work overlap)

For each provider h, define A_h = {z: C_h(d,z) <= min_j C_j(d,z)+epsilon}. The stopping condition is exactly V subset A_h for at least one h. Every completion belongs to at least one A_h because a cheapest provider exists.

Proof: membership in A_h is the pointwise inequality used in R_h; requiring it for every z in V gives the maximum inequality. Therefore the finite decision problem has the DRD stopping structure, including overlapping regions. Nonlinear bundle arithmetic does not prevent this reduction: it changes how A_h is represented or evaluated. Persistent group costs change the acquisition cost model, not this stopping equivalence.

Consequently, an explicit-world hyperedge-cutting proposal would need an algorithmic advance beyond applying DRD to quote worlds.

### Proposition C: exact adaptive optimum (classical Bellman oracle, NOT new)

For persistent activation use state (V,T,G), where T is the already-asked question set and G the activated groups. For per-contact costs, use (V,T) if no further session state is needed. Let actions B be legal unasked batches, V_(B,a) the nonempty answer branches, and k(B,state) their incremental cost.

F(state) = 0 if the stopping condition holds; otherwise

    F(state) = min_B [ k(B,state) + max_a F(successor(state,B,a)) ].

If no legal actions remain and stopping fails, F = infinity. Every action asks at least one new question, including zero-cost questions, so the recursion is acyclic.

Proof by induction on the number of unasked questions: each policy must choose a first batch, incurs its cost, and faces one of the feasible answer branches. An adversary chooses the branch with largest remaining cost. The induction hypothesis makes each branch value exact; minimizing over first actions gives the optimum. A minimizing policy attains the bound. An expected-cost version replaces max with a declared conditional distribution; it solves a different objective.

This is a strong experimental oracle, but exponential. With n binary questions, transcript states are at most 3^n (unasked/0/1); unrestricted candidate batches can number 2^n per state, before answer enumeration and bundle evaluation. General finite answers give at most product_q(1+number of possible answers to q) transcript states. No polynomial-time or approximation guarantee follows from memoization.

### Proposition D: single-question worst-case regret gain can be arbitrarily inefficient

An analytical stress test, not a measured MedBridge result. Use epsilon=0, two eligible providers and k>=2 binary inclusion facts x_i. Let

    C_A(x) = 2 * product_i x_i;     C_B(x) = 1.

Initially the minimum achievable worst-case regret is 1. Each field query x_i costs 1. A separate authoritative summary question reveals the product at cost M. For persistent activation, set setup costs to zero; the model therefore includes this instance. It also permits a batch of all k fields at cost k.

Consider greedy selection by worst-case reduction of r(V)=min_h R_h(V), divided by question cost. After any one field query, the answer x_i=1 leaves both product values possible, so worst-case residual r remains 1. Its guaranteed one-step gain is zero. The summary resolves the decision in either branch and has gain 1; greedy chooses it and pays M.

A legal policy instead queries the k fields, stopping immediately if any is zero. Its worst-case cost is k. Therefore OPT <= k and greedy/OPT >= M/k, unbounded as M grows. With a fixed shared setup s, the cheap batch costs s+k and the same argument applies against an appropriately priced summary.

This refutes a universal guarantee for THAT one-step, worst-case regret-density heuristic. It does not refute all information-gain methods, HEC, every stochastic greedy method or all existing bundle algorithms. The construction has Boolean-function precedents; it is not presented as a publication-new lower bound. If the product has no such summary question, that specific instance is inapplicable.

### Proposition E: identifiability is necessary for guaranteed completion

Partition Z by the complete vector of all available question answers. Finite clarification can always reach a sound recommendation iff every nonempty answer-equivalence class lies inside at least one A_h.

Proof: asking every question leaves precisely its equivalence class, so the condition is sufficient. If a class has no common safe recommendation, all its worlds give identical answers to every question; no adaptive policy can distinguish them or choose a recommendation safe in all of them. Thus the condition is necessary.

This is standard identifiability reasoning, not a new algorithm. It prevents a false promise that unlimited clarification must resolve every quote. Refusals, vague replies and missing price bounds can make abstention unavoidable.

## 5. What remains a plausible research target

The narrow target is **efficient implicit batch selection for conditional quote bundles**, with cost measured per provider session and stopping based on a robust recommendation. Here “implicit” means avoiding enumeration of every possible quote completion AND every possible subset of questions.

A candidate architecture, not a certified novel algorithm:

1. Represent caps/inclusions as provenance-linked factors, retaining shared facts.
2. Compute sound pairwise cost-difference bounds without expanding every completion.
3. Maintain unresolved decision conflicts, including multiworld conflicts when acceptable providers overlap.
4. Find a provider batch that resolves relevant bundle dependencies, charging setup once for that session.
5. Update the representation after answers and stop only with Proposition A's certificate.

All five steps have existing general analogues. The possible new contribution is a proved efficient operation in steps 2-4 for a well-defined factor class, together with a policy-cost guarantee. That operation has NOT been derived here. Do not name this architecture and call the name an algorithmic invention.

Specific hurdles before proceeding:

- A polynomial bound must include the batch-selection oracle, not hide a 2^n subset search.
- Bounded bundle size or a tree-shaped cost expression alone does not automatically make the adaptive acquisition policy tractable. The query structure and grouping must be covered by the theorem too.
- A lower bound on the cheapest hindsight certificate is not the adaptive optimum. Do not divide policy cost by it and claim a proved competitive ratio without a valid analysis.
- Pairwise conflicting worlds may be insufficient when acceptable-decision regions overlap: sets {A,B}, {B,C}, {A,C} have nonempty pair intersections but empty total intersection. DRD already addresses such multiway conflicts.
- Macro-tests can encode every batch into ordinary decision-tree models, but their exponential number matters. An actual advance could be avoiding that expansion with a proved efficient oracle; merely observing it is not an advance.
- Small quote sets (the UI compares up to four providers) do not by themselves bound the number of unresolved facts or possible transcripts.

Go/no-go: no implementation under a “new algorithm” claim until a concrete structural lemma, an efficient operation exploiting it, and an end-to-end bound survive comparison with the sources above. This review does not certify that the narrow target is absent from all literature.

## 6. Strong baselines and fair comparisons

Use identical structured quotes, requirement vectors, available questions, answers, group costs and tolerance. Separate worst-case and Bayesian tracks; a Bayesian comparator needs the same stated prior, and guarantees must be reported in their original setting.

| Comparator | Role |
|---|---|
| Current catalogue minimum; current patient quote audit | Separate product references; neither is ground truth. Do not conflate their functionality. |
| Ask all fields, grouped by provider | Simple safe upper bound when identifiability holds; often a strong setup-cost baseline. |
| Robust minimax-regret recommendation, no questions | Decision-quality reference at zero acquisition cost. |
| One-question regret-density; uncertainty-width; entropy heuristics | Weak/medium acquisition references; include setup charges and the complementarity stress test. |
| Group-aware batch greedy, including small exhaustive batch search | Tests whether batching alone explains improvement. Report batch-size limits and tuning. |
| Applicable MinSet/explorable-uncertainty algorithm | Strong comparison on the additive subclass where its assumptions hold. Do not silently alter it for nonlinear instances and retain its theorem. |
| HEC/DRD with explicit completion worlds and legal batch tests | Strong decision-directed Bayesian reference on small instances; report expansion costs and whether cost assumptions match. |
| Independent exhaustive Bellman policy | Exact worst-case and, separately, expected-cost optimum on small finite instances. Validate independently of any proposed optimized representation. |
| Generic scenario-tree optimization / branch-and-bound | Computational reference, subject to matching legal batch/session semantics and an optimality gap. A static query-set MILP is not an adaptive optimum. |
| Future candidate with implicit compression disabled; grouping disabled; bundle dependence removed | Ablations for the exact claimed mechanism. Removing dependence can invalidate certificates, so compare safety as well as speed. |

## 7. Before/after experiment specification, no invented results

Algorithm-only track: independently adjudicated structured inputs. End-to-end track: the same held-out documents through a fixed parser, with extraction errors reported separately. Improve neither extraction nor available information only for the proposed method.

Vary providers, facts, bundle depth/overlap, correlations, caps, setup-to-field-cost ratio, unanswered terms and epsilon. Include additive cases, complementary bundles, decisions safe before full identification, indistinguishable unresolved cases, and cases where grouping offers no benefit. Split by entire provider/template when evaluating generalization. Do not tune on test structures.

Primary acquisition metrics: total declared clarification cost, provider sessions, field count, rounds and regret at matched budgets. Report achieved cost to certification and certification rate together: a method that abstains everywhere must not appear best because it asks nothing. For exact-oracle cases report ALG/OPT only when OPT is positive and finite, and separately count OPT=0 and infeasible instances.

Safety/quality: false certificates, scope mismatch, modeled worst-case regret, realized excess cost in declared completions, unresolved rate and model-coverage violations. Currency conversions and fixed requirements must match across methods. A zero false-certificate count in samples does not replace a correctness proof.

Computation: end-to-end runtime, preprocessing, oracle calls, answer/batch enumeration, peak memory, timeout rate and solver gap. “Number of questions” alone can hide expensive repeated contacts; “solver time” alone can hide exponential preprocessing.

Use paired instances and declared seeds, report distributions and paired uncertainty intervals, and publish all failures/timeouts. Synthetic cases establish model behavior, not actual patient savings. Real coordination-time or financial claims require appropriate independently assessed data or a user study.

Success requires BOTH a cleared algorithmic novelty claim and reproducible improvement against the strongest applicable baselines. Theoretical optimality of exhaustive search proves no speed advantage. Better synthetic scores alone prove no originality. We have run no experiments in this investigation and have no improvement result to report.

## 8. Explanation for the supervisor

“Our quote-comparison problem includes conditional package inclusions and the effort of contacting providers. We checked the closest theory: uncertain set selection, decision-region determination and shared-cost testing already cover the obvious mechanisms. We can prove when a recommendation is safe, compute an exact small-instance policy optimum, and exhibit a failure of one-question greedy. Those are foundations and evaluation tools, not yet our new algorithm. The outstanding research task is an efficient implicit batch-selection method with a new structural theorem and a proved policy-cost guarantee. We are not claiming that result before deriving it.”
