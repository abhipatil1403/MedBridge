# What MedBridge can honestly claim

This file separates authorship of an implementation from scientific novelty.
The v3 results must be read with `results/residual-hybrid/summary.md`, the raw
samples and `HYBRID-PROTOCOL.md`. This is an experimental systems artifact, not
a certified original optimization algorithm merely because we wrote its code.

The completed v3 study fixes the old dense coverage defect, but also finds that
compact global search is faster than the full adaptive hybrid on aggregate.
Consequently, hybrid selection itself is not a demonstrated novel advantage.
Read `results/residual-hybrid/INTERPRETATION.md` before quoting performance numbers.

## Defensible contribution statement

> We formulate and implement a finite residual workflow planning model that
> jointly represents current action-specific approvals, immutable execution
> history, uncertain effects, shared resources and alternative continuations.
> Our hybrid architecture combines dependency-local reuse, revalidated incumbent
> plans and bounded exact solver fallback. We provide independently checked
> implementations and a reproducible evaluation of where this specialization
> helps, where generic cached solvers match it and where they are preferable.

"We formulate" means this paper explicitly specifies the problem and assumptions;
it does not mean no prior researcher has formulated a related problem. Our
concrete authored artifacts are the model/implementation, integration/checking
boundary, experiment suite, comparisons and reported engineering findings.

Potential paper framing: **Consent-Preserving Residual Workflow Planning:
A Hybrid Implementation and Comparative Evaluation.** A systems/evaluation
contribution still needs a convincing literature comparison and independent
review. Publication readiness and novelty are not established by passing tests.

## What is implemented by us

- A domain-independent finite contract with exact workflow/action scope binding,
  declared evidence, authority epochs, AND/OR prerequisites, shared capacities,
  mutually exclusive branches, review packages and three execution-outcome states.
- A component projection and invalidation implementation that retains historical
  resource/goal dependencies after current action parameters change.
- A native compact search implementation with conservative integer bounds and
  validated incumbent reuse, plus a fixed routing policy and Node HiGHS fallback.
- A common final feasibility checker, authenticated analysis-only API, CLI and
  adapter to the existing MedBridge review engine. This does not authorize effects.
- Exact comparison implementations, independent finite oracle checks, held-out
  generated cases and reproducible positive/negative performance evidence.

These are contributions to this software and experimental study. They are not
automatically novel general algorithms, security primitives or theorems.

## What prior work prevents us from claiming

| Tempting claim | Why it is not justified |
|---|---|
| We invented choosing a solver for a problem instance | Solver portfolios and algorithm selection have a long history, including [SATzilla (JAIR 2008)](https://www.cs.ubc.ca/~kevinlb/papers/SATzilla-full.pdf). Our routing is a fixed heuristic, not a new learned selector. |
| We invented exploiting independent subproblems and caching their solutions | Decomposition-aware search is established, including [Dechter and Mateescu (Artificial Intelligence, 2007)](https://www.paradise.caltech.edu/~mateescu/papers/andor_search_spaces.pdf). |
| We invented counterexample-guided synthesis | [Solar-Lezama's sketching work](https://www2.eecs.berkeley.edu/Pubs/TechRpts/2008/EECS-2008-176.html) predates this project. |
| Selective approval repair is our invention | [Authorization Closure Graph](https://arxiv.org/html/2609.32428v1) already addresses selective fixed-action authority repair; its narrower scope does not make graph invalidation our invention. |
| Evidence/history separation and unknown-outcome reservations are new | [Matoi](https://arxiv.org/html/2610.21394v1) already treats evidence, authority and occurrence history separately. |
| Authorization-aware workflow optimization is new | [Bi-objective Workflow Satisfiability](https://arxiv.org/abs/1512.07019) already studies constrained workflow authorization optimization, although its assignment variables differ from our continuation model. |

The recent authorization papers above are preprints. The classic planning/search
literature is also relevant; no claim of being first follows from comparing only
LLM-agent papers. Branch-and-bound, fractional knapsack bounds, weighted set
cover, MILP and SMT are explicitly treated as existing techniques.

## Evidence and limits

Agreement with an independent exhaustive oracle and separately encoded solvers
supports correctness on the tested finite cases. Abstraction-level arguments
explain why the declared compact extrema, cache projections and pruning bounds
are sound. They are not machine-checked proofs over deployed connectors.

Timing improvements, if measured, are conditional on workload structure, cache
state, solver implementation and platform. Same-language cached HiGHS and compact
global search are especially important comparators. An adaptive fallback cannot
claim a better optimum than the same HiGHS backend solving the same model.

Do not claim clinical benefit, real human review time saved, minimum conversation
turns, universal superiority, arbitrary graph/cycle support, remote exactly-once
execution or autonomous approval. Declared review cost is a synthetic proxy and
prospective human acceptance is an assumption of planning. The API remains
analysis-only; live execution requires its existing database guard.

## Explanation for a supervisor

> The innovation we are investigating is a specific planning architecture for
> continuing partly executed, approval-controlled workflows. We wrote the model,
> cache/revalidation logic, compact search and integration, and compared them
> against generic exact solvers. We are not calling existing optimization methods
> our inventions. The result is an implemented and evaluated systems contribution;
> whether it is a publishable research novelty depends on the comparative findings
> and whether the precise problem and architecture add something beyond prior work.
