# Research proposal: Joint Resolver Cuts for Approval-Constrained Policies

**Superseded novelty assessment:** [the subsequent algebraic audit](JRC-NOVELTY-AUDIT.md) rejects the current JRC formulation as a defensible new algorithm. It identifies a standard disjunctive linearization, proves its certificate interpretation, exhibits an unbounded relaxation weakness, and derives an established stronger formulation. Retain this document as proposal history, not as the current novelty claim. For a measurable product study, see [the pipeline comparison protocol](PIPELINE-COMPARISON-PROTOCOL.md).

Literature review date: 11 December 2026.

Status: a proposed algorithmic research direction, not an established first-in-the-world algorithm. No application code, database, approvals or execution behavior changes with this document. No new experiment was run. The mathematical arguments below are paper-level derivations, not machine-checked proofs or evidence of empirical superiority.

## 1. Decision

Do not call the existing Residual Approval Planner a novel optimizer. Its completed experiments establish useful engineering and correctness evidence, but compact global search outperformed the adaptive hybrid in aggregate. See [the recorded interpretation](results/residual-hybrid/INTERPRETATION.md).

Investigate one narrower algorithmic contribution: **a joint information-and-permission lower bound for exact contingent policy search**, represented by conflict constraints with alternative grant-repair packages. Working name: **Joint Resolver Cuts (JRC)**.

The contribution would be the precise cut family, a correct way to generate it, and demonstrated computational benefit over strong competing bounds. AO* search, linear programming, decision-region hypergraphs, weighted cover, and solver portfolios are existing methods. Naming their combination does not establish novelty.

## 2. Closest literature and what it rules out

| Primary source | Established contribution relevant here | Boundary for our proposal |
|---|---|---|
| [Authorization Closure Graph, 2026 preprint](https://arxiv.org/html/2609.32428v1) | Versioned authorization dependencies and minimal repair for a fixed candidate action. Appendix A.2 explicitly separates that problem from minimizing a conversation across alternative plans. | Alternative-policy optimization is outside its stated repair problem. That is a scope distinction, not proof that nobody else solves it. |
| [Matoi, 2026 preprint](https://arxiv.org/html/2610.21394v1) | Selective evidence revalidation, authority/history separation and uncertain-effect handling. Its prototype bounds composition and excludes general AND-joins/cycles. | Do not claim these safety mechanisms as ours. They can define trusted inputs to a planner. |
| [Bi-Objective Workflow Satisfiability and Workflow Resiliency](https://arxiv.org/abs/1512.07019), revised 2016 | Optimization over constrained workflow authorization and resiliency. | Authorization-aware optimization already exists; our variable is a contingent interaction policy, not simply a user-to-task assignment. |
| [Near Optimal Bayesian Active Learning for Decision Making, 2014](https://publications.ri.cmu.edu/storage/publications/pub_files/2014/4/javdani14hec_extended.pdf) | Decision Region Determination (DRD), overlapping acceptable decision regions, and HyperEdgeCutting. | Asking only enough questions to choose a valid action and using conflict hyperedges are not new. Our candidate must account for authority that is acquired by a request, rather than merely inferred from a test. |
| [Submodular Surrogates for Value of Information, AAAI 2015](https://las.inf.ethz.ch/files/chen15submsrgtvoi-long.pdf) | DIRECT efficiently approximates decision-directed information acquisition through a submodular surrogate. | Entropy reduction is an insufficient main baseline. Compare DIRECT on the shared passive-test subcase and explicit adaptations on the full problem. |
| [Decision-Theoretic Troubleshooting: A Framework for Repair and Experiment, UAI 1996](https://arxiv.org/abs/1302.3563) | Joint choice of observations and state-changing repairs. The linked arXiv upload is later than the original work. | Merely combining sensing and permission-changing actions is not a new planning principle. Grant acquisition needs a specific algorithmic treatment. |
| [Compiling Uncertainty Away in Conformant Planning with Bounded Width, JAIR 2009](https://arxiv.org/abs/1401.3468) | Structured compilation of uncertain planning. The arXiv upload is 2014. | Belief-space planning and bounded-width reductions cannot be claimed as inventions here. |
| [Algorithms for Omega-Regular Games with Imperfect Information, 2007](https://lmcs.episciences.org/1094) | Symbolic antichain methods for partial-observation strategy synthesis. | Belief compression, dominance and antichains alone are insufficient novelty claims. |
| [Who Should Verify? Reviewer Selection with Partial Information and Outcome Audits, November 2026 preprint](https://arxiv.org/html/2611.26770v1) | Separately priced reviews and answer keys, complementarities, certificates, and an optimal policy for a restricted binary model. | The statement that two individually unhelpful purchases can be useful together is already known. Its reviews concern predictions and scoring, rather than permission to execute a workflow. |
| [Stochastic Function Certification with Correlations, April 2026 preprint](https://arxiv.org/abs/2604.02611) | Priced probing to certify a Boolean property under correlated scenarios; includes LP-based techniques. | A certificate-cost lower bound alone is not enough. We must compare the actual relaxation and determine whether JRC is a direct specialization. |
| [Logic-Based Benders Decomposition](https://arxiv.org/abs/1910.11944) | General inference-based subproblem cuts and decomposition. | Lazy cuts, feasibility certificates and a solver-backed separator are established machinery. |
| [LAO*, Artificial Intelligence 2001](https://ai.dmi.unibas.ch/research/reading_group/hansen-zilberstein-aij2001.pdf) | Heuristic search over policy graphs; discusses the established acyclic AO* setting too. | The policy search engine is infrastructure, not the proposed novelty. |

These primary sources were checked across authorization, planning, active testing, certification, and optimization. This is a targeted review, not a systematic review of every publication or a novelty certification. Absence of a matching search result is not evidence of absence.

## 3. The precise gap to investigate

Within the sources reviewed, I did not identify this exact combination of a bound and its generator:

> At an uncertain workflow state, derive shared-cost constraints saying that every successful policy must either distinguish an incompatible set of possible worlds, or acquire an entire permission package that makes one continuation safe in all those worlds. Use those constraints to lower-bound interaction cost and prune exact policy search, including workflows coupled by shared resources.

This is a **candidate computational gap**, not an established globally unaddressed problem. The decisive comparison is with DRD/certification relaxations and diagnosis-and-repair search, not only recent LLM-agent papers.

There are two different research questions:

1. Can choosing queries and approval requests together reduce interaction cost compared with a policy that commits to a plan first?
2. Does the proposed JRC bound solve that joint optimization more efficiently than existing exact search and relaxations?

The first motivates the problem. Only the second, plus a nontrivial mathematical distinction from prior bounds, supports the proposed algorithmic contribution. An exact generic solver can obtain the same optimum.

## 4. Restricted model before claiming a theorem

Study a bounded **prepare-then-execute episode**. The planner may verify outcomes and request approvals; it performs the selected workflow only after that preparation policy reaches a valid leaf.

- H is a finite, explicitly defined set of possible worlds. A world includes correlated unresolved execution outcomes and fixed response profiles for requests. Do not assume independent unknown bits unless that is part of the instance.
- B, a nonempty subset of H, is the current set of worlds compatible with observations.
- A is the set of current, exact-scope, unused grants. Consumed grants are excluded before the episode.
- E is a finite set of interactions. Each can be used at most once in an episode and has nonnegative declared cost c(e). Costs are experimental prices, not measured human minutes.
- An interaction has a deterministic observation o_e(h) in each world. Stochastic finite outcomes can be represented through a finite scenario model, with the resulting size explicitly counted.
- Read-only verification changes B, not permission. An approval request changes B through its response and adds only the grants actually accepted. A denial adds no grant.
- Request e has a declared optimistic grant set G_e: every grant that a successful response could add. This optimistic set is used only in the lower bound, never as real permission.
- The contract, effect payloads and grant scopes remain fixed within the episode. Grants do not expire or get revoked during it. A concurrent contract/epoch change invalidates the episode and triggers revalidation; there is no theorem here about arbitrary concurrent revocation.
- A terminal plan p must achieve a fixed declared target and be safe in every h in B under A. Its safety check includes prerequisites, shared capacities, mutexes, immutable history and exact grant consumption. Denote this predicate F(p,h,A).
- Adding valid grants cannot make a fixed p unsafe. Physical effects and resource use are unchanged by an approval request. Grant-dependent negative guards are outside this initial model.
- No newly executed workflow effect occurs between interactions. Interleaved execution, adaptive revocation, arbitrary cycles and continuous-time effects are future extensions, not silently included.

The objective is minimum worst-case total interaction cost among policies that meet the target in every possible response branch. An impossible branch makes the target infeasible; do not hide it by declaring HOLD a zero-cost successful leaf. Model an explicit escalation outcome if escalation is an acceptable target.

The expected-cost variant requires a declared prior; it is a separate objective. First prove and evaluate the worst-case version without a learned probability model.

Shared resources can couple all actions. The model and bound do not require decomposition into independent workflow components. This does not imply good worst-case runtime on dense instances.

## 5. Proposed cut family

At state s=(B,A,U), U records already used interactions. Take any nonempty K subset of B with no currently authorized common completion:

    there is no p such that F(p,h,A) holds for every h in K.

K is a conflict. Singleton conflicts capture missing permission for a known world; larger conflicts can capture incompatible resource/prerequisite outcomes. Pair conflicts alone are insufficient: three plans can cover the three pairs of three worlds while no plan covers the whole triple. DRD already motivates higher-order conflicts; that observation is not ours.

For a fixed actual world h in K, define:

- D(K,h): unused interactions whose response in h differs from their response in at least one other world in K.
- R(K): all inclusion-minimal sets R of unused approval interactions for which some common completion becomes safe throughout K if their optimistic grants are added:

    exists p: for all w in K,
      F(p,w,A union (union over e in R of G_e)).

Ignoring request prerequisites, refusals and ordering in this repair computation is optimistic and therefore permitted for a lower bound. Actual policy search must enforce all of them.

Introduce x_e in [0,1], representing whether an interaction is purchased on the h-path, and z_(K,R) in [0,1] for repair-package choices. Add:

    sum over e in D(K,h) of x_e
      + sum over R in R(K) of z_(K,R) >= 1

    z_(K,R) <= x_e                for every e in R.

All conflicts share the same x variables. Consequently one request that helps several conflicts is priced once. A conjunction of approvals contributes through a whole package, not by pretending one grant completes it. An approval request that also reveals information can occur on both sides; the relaxation may be weak, but remains a lower bound.

For each h in B, minimize sum_e c(e)*x_e over a chosen family of conflicts containing h. Call its LP optimum L_h(s). Then use:

    L(s) = max over h in B of L_h(s).

This is a path-wise relaxation: different h may choose incompatible purchases. It deliberately ignores that a real policy must share decisions before observations separate worlds. That makes it optimistic, not exact.

## 6. Proofs available for this model

### Proposition 1: each joint resolver constraint is necessary

Fix a successful policy and its path in actual world h. If the path buys an interaction in D(K,h), the distinguishing term is at least one. Otherwise every observation on that path is identical in every world in K. Hence all K worlds follow the same path to the same terminal plan p. Let Q be the approval interactions purchased on that path. The actual granted set is a subset of A union union_(e in Q) G_e. By monotonicity, p is safe for K with those optimistic grants. A finite inclusion-minimal R subset of Q therefore belongs to R(K). Set its z to one. The package constraints hold. This proves necessity.

This argument depends on fixed response functions and the prepare-then-execute restriction. It does not prove the constraint for arbitrary history-changing tool effects.

### Proposition 2: admissibility

For every successful policy and every h, its binary path purchases satisfy every resolver constraint by Proposition 1. The LP is a relaxation, so L_h(s) is no greater than that path's remaining cost. Taking the maximum over h gives L(s) no greater than the policy's worst-case cost, hence no greater than the optimal worst-case policy cost.

If a prior is supplied, sum_h Pr(h|B)*L_h(s) similarly lower-bounds expected remaining cost. This is not a proof that the expected-cost and worst-case optimal policies coincide.

### Proposition 3: missing conflicts are safe; missing repair alternatives can be unsafe

Omitting a valid conflict removes a necessary constraint and weakens the bound, preserving admissibility. Omitting a repair package removes a feasible way of satisfying a constraint and can raise the bound above the real optimum. Therefore repair families must be complete, or conservatively over-approximated, before a cut is used for pruning. Proving validity for a few sampled repair packages is insufficient.

A restricted-column LP can overestimate a minimization optimum. Column generation therefore needs a certified pricing termination condition; an unfinished restricted master is not automatically a valid pruning bound. Begin with explicit enumeration on small models. Efficient certified package generation is an unresolved algorithmic task, not an already delivered result.

### Proposition 4: strictly stronger than separate relaxed bounds on a family

Let H={a,b}. Plan p_a works only in a and needs grant g_a; p_b works only in b and needs g_b. A read-only test q identifies the world. Each interaction costs one. There is no other plan or interaction, and requests always accept without revealing the world.

The singleton conflict {a} forces x_g_a >= 1 on path a. The conflict {a,b} has no repair package and forces x_q >= 1. Thus L_a=2; symmetrically L_b=2. Testing first and requesting the applicable grant achieves cost two, so the bound is tight on this instance.

If information is free, the relaxed optimum is one. If grants are free, it is also one. Their maximum is one, strictly below the joint bound of two. A policy that obtains both grants and tests costs three.

This proves a separation from these two deliberately defined relaxed bounds. It does NOT prove separation from DIRECT, optimal troubleshooting, an existing strong certificate LP, or a generic solver's relaxation. Finding that stronger distinction is a novelty gate.

### Proposition 5: finite exact policy search

The exact recurrence is:

    V(s)=0                                 if a common terminal plan exists
    V(s)=min_e [c(e)+max_o V(successor(s,e,o))] otherwise.

Only nonempty observation branches are considered. Actual responses update actual grants. Exhausting interactions without a valid terminal plan has value infinity. Each transition consumes an unused interaction, so recursion is finite. Exhaustive evaluation is exact by backward induction on the remaining interactions. An admissible bound can prune a branch only when it cannot beat a validated complete policy incumbent.

This is standard AND/OR reasoning. The proposed contribution is the resolver bound and its certified construction, not Bellman's recurrence. Timeouts must return a validated incumbent plus an honest bound gap, or an unresolved result; never a fabricated optimum.

## 7. Algorithm to investigate

1. Build a finite snapshot from workflow constraints, current grants and durable history.
2. Search over verification and approval-request policies, branching on every modeled response.
3. At a search state, use the existing residual feasibility model as a subroutine for common terminal completions. This static solver is not the policy optimizer.
4. Generate a small family of certified conflicts and complete/optimistic repair families. Solve their shared-cost LP.
5. Prune with its lower bound; obtain upper bounds only from fully validated feasible policies.
6. Add further conflicts when the current bound is weak. Count all conflict discovery, package generation, LP solving and final validation inside runtime.
7. Recheck exact permission and state versions at real execution. A lower-bound proof never substitutes for approval.

There may be exponentially many worlds, conflicts, plans and packages. No polynomial algorithm or approximation guarantee is claimed. A practical implicit generator and a nontrivial analysis of its cost are research work still to be done. Do not introduce a new width parameter merely to rename existing treewidth or contingent-width results.

## 8. Strong, fair baselines

| Baseline | Role and fair comparison |
|---|---|
| Independent exhaustive policy-tree oracle | Small instances: enumerate responses and policies through a separately implemented semantic model. Check optimum, infeasibility and every leaf's safety. |
| Same policy search with zero, separate-relaxation, and clairvoyant-completion bounds | Isolate the actual benefit and overhead of JRC. Same branching order, memoization, terminal solver and implementation language. |
| Generic scenario-tree MILP using HiGHS, plus CP-SAT if available | Encode the same adaptive policy and nonanticipativity, not a static action subset. Charge policy-tree construction and validation. Warm starts deserve a separate matched comparison. |
| Exact finite belief-state dynamic programming / AO* | Strong general exact comparator with established admissible heuristics. Give it the same budget and target. |
| DRD HEC / DIRECT | Unmodified on the passive-test, fixed-authority subcase. On the full model, label every adaptation and specify how grant acquisition, denials and terminal feasibility are handled. An algorithm cannot be called unsafe merely because its original problem excludes grants. |
| Diagnosis-and-repair and certificate-based formulations | Attempt an explicit reduction before implementation. If our cuts fall directly out of their relaxation, treat JRC as a specialization unless a genuinely different theorem is found. |
| Current planner / approve-all / entropy greedy | Useful product and weak-policy references, not sufficient evidence for algorithmic novelty. The current planner is static and does not solve the new policy problem. |

For exact methods, equal optimum is expected. Claiming better objective quality over an exact baseline that solved the same model would indicate a bug or inconsistent model. Test improvement in computational effort, solved coverage, bound quality and certified anytime gap. Interaction-cost savings concern restricted policy baselines, not equally optimal exact solvers.

## 9. Experiments that could support or reject the contribution

Freeze the model, generator families, costs, budgets and analysis before tuning.

- Small exhaustive cases: include grant denial, response-dependent approvals, shared requests, three-world conflicts, no-solution branches and correlated effects. Verify every generated cut against every successful policy path. Check the missing-package failure deliberately.
- Structured and fully coupled cases: vary shared-budget density, AND/OR structure, number of worlds, query informativeness, grant-package overlap and grant/query complementarity. Include cases where ordinary global MILP is excellent.
- Negative controls: known worlds, all grants present, no useful tests, independent trivial workflows, and instances with many alternative repair packages where cut generation is expensive.
- Authentic replay: use de-identified workflow structures with known simulated outcome/response profiles, or prospectively collected consented traces. Label synthetic extensions. Do not infer real user approval behavior from invented probabilities.
- Generalization: hold out entire graph/response families, not only random numerical seeds of templates already used to design the method. Keep old benchmark templates as regressions, not fresh evidence.
- Ablations: remove higher-order conflicts, replace packages by a sound weaker relaxation, remove joint shared-cost accounting, disable lazy generation, and compare identical search with JRC disabled.
- Report safety violations, infeasibility errors, optimality agreement, bounds versus oracle, policy cost, number of requests, search nodes, peak memory, total latency and solve coverage at fixed time budgets.
- Include construction, preprocessing, LP, terminal-solver and validation costs. Separate cold and warm runs. Report censored timeouts without comparing solved-only medians as overall speedups.
- Use paired instance-level comparisons with uncertainty intervals clustered by independently generated workflow. Repeats measure timing noise; they do not manufacture independent workflows. Publish negative findings, raw instances, hashes, seeds, commands and dependency versions.

No paid model calls or hosting are necessary for the initial finite-model study. Real human effort or clinical benefit requires separate evidence.

## 10. Gates before modifying the production implementation

1. **Novelty:** compare the algebra and reduction with DRD, stochastic certification, troubleshooting and Benders. If the same bound already exists under a renaming, reject the novelty claim. Ask an algorithms/planning researcher to inspect the formulation and proof.
2. **Mathematics:** complete a sound package-generation algorithm, prove its pruning certificate, and find a structural or bound-strength result beyond Proposition 4's simple comparison. A general approximation claim requires its own proof; adaptive submodularity must not be assumed.
3. **Falsification:** independently check tiny instances, all cuts, denials and nonanticipativity. A single overestimating lower bound invalidates exact pruning.
4. **Empirics:** show an independently held-out regime where the new bound helps a strong matched exact search after all overhead, and document where it loses. If it merely beats approve-all, the algorithmic claim is too weak.
5. **Integration:** only after the above, consider an analysis-only prototype before changing the live planner. Preserve the existing approval guard and use current residual solvers as completion oracles.

## 11. What to tell the supervisor now

> Our present hybrid planner is an implemented systems contribution, but we have not established a genuinely new algorithm. The proposed research is an exact interaction-policy planner using joint resolver cuts: each cut requires either enough evidence to distinguish incompatible states or a complete permission package that makes one continuation valid across them. We have derived admissibility and finite-model correctness arguments and a small strict separation from separate relaxed bounds. The novelty question is whether this particular relaxation and its efficient generator go beyond existing decision-region, certification and troubleshooting methods. We will test against exact adaptive-policy solvers and matched ablations before claiming an algorithmic improvement.

Do not currently say that we invented safe agent authorization, achieved minimum real dialogue turns, beat generic exact optimization, proved a polynomial solver, or have a publication-ready novel algorithm. The original-method claim remains a testable hypothesis, and the previous benchmark results do not validate this new proposal.
