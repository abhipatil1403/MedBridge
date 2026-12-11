# Joint Resolver Cuts: novelty decision and strengthened proofs

Date: 11 December 2026. Status: mathematical/documentation audit only. No implementation, solver experiment, deployment or paid model evaluation was performed for this audit. This supersedes the novelty hypothesis in [the initial proposal](JOINT-RESOLVER-RESEARCH-PROPOSAL.md).

## 1. Decision

**Do not implement JRC on the premise that it is a genuinely new algorithm.** Its current inequalities are a standard extended linearization of a monotone disjunction of conjunctions. With every conflict included, their binary feasible sets encode a minimum-cost optimistic acquisition certificate. The policy search is established finite belief-state AND/OR search.

This conclusion rests on an explicit algebraic reduction below, not merely on the fact that a general planner could express the problem. It does not assert that a published paper uses the name JRC, nor that every consent-specific application detail has already appeared together. It establishes that the proposed algorithmic ingredients do not justify the claimed novelty.

An additional negative finding is substantive: the original LP can underestimate even a one-world mandatory-approval cost by an arbitrarily large factor. A stronger standard disjunctive formulation repairs that particular weakness; it does not create a new algorithm.

## 2. Closest established methods

| Source | Relevant boundary |
|---|---|
| [Javdani et al., Near Optimal Bayesian Active Learning for Decision Making, 2014](https://publications.ri.cmu.edu/storage/publications/pub_files/2014/4/javdani14hec_extended.pdf) | DRD already chooses tests until a common acceptable decision exists, with overlapping regions and higher-order conflicts. Our permission acquisition adds performed-action state, but does not invent conflict-directed information acquisition. |
| [Chen et al., DIRECT, AAAI 2015](https://las.inf.ethz.ch/files/chen15submsrgtvoi-long.pdf) | Established decision-directed active testing; a stronger comparison than entropy greedy on the passive subcase. |
| [Deshpande, Hellerstein and Kletenik, SBFE and stochastic submodular cover](https://www.sci.brooklyn.cuny.edu/~kletenik/publications/soda.pdf) | Priced partial observations, certificates, cover formulations and primal-dual reasoning are established. Their approximation guarantees depend on assumptions, including submodularity and the stated distribution model, which our arbitrary grant prerequisites do not automatically satisfy. |
| [Balas, Disjunctive programming: Properties of the convex hull of feasible points](https://doi.org/10.1016/S0166-218X(98)00136-X); [Kis and Horvath, open-access treatment of ideal disjunctive formulations](https://link.springer.com/article/10.1007/s10107-021-01652-z) | OR-of-polyhedra formulations and convex-hull lifting are established. The derivation in this audit is self-contained; no claim of a new disjunctive-programming theorem is made. |
| [Breese and Heckerman, Decision-Theoretic Troubleshooting, UAI 1996](https://arxiv.org/abs/1302.3563) | Joint observations and state-changing repair predate current agents. Do not present permission-changing actions alone as a new planning principle. |
| [Zong, Lehtonen and Rintanen, Cost-Optimal Decision Diagrams for SBFE, June 2026 preprint](https://arxiv.org/html/2606.24672v1) | Exact cost-sensitive decision strategies with branch-and-bound, heuristics and caching are already being studied. Renaming a policy cache or adding a completion solver is insufficient. |
| [Authorization Closure Graph, September 2026 preprint](https://arxiv.org/html/2609.32428v1) | Fixed-action authorization repair is narrower than alternative-policy optimization. Its scope exclusion motivates a question but cannot establish algorithmic novelty. |

Important distinction: the whole approval problem is **not automatically ordinary SBFE**. Knowing that a user would approve does not constitute obtaining approval. If there is one known world and a known yes-response, SBFE of a constant hidden truth needs no test, while execution may still require a real request. Keep purchased/performed actions in the state. The exact certificate reduction below concerns that acquisition state; it does not erase permission into epistemic certainty or import SBFE approximation guarantees.

## 3. Assumptions needed for the proofs

Use the bounded prepare-then-execute model from the proposal, with these explicit conditions:

1. H and E are finite; each interaction is used at most once. The outcome o_e(h) is fixed for every e and h during the episode.
2. The recorded observation includes the complete grant/denial result, exact scope and other data needed to update authority. Identical observations must induce identical observable authority updates.
3. Permissions, contracts and effect payloads do not expire, revoke or change during the episode. Monotone grant addition cannot invalidate a fixed plan.
4. Verification and approval acquisition do not execute the workflow's new external effects. Unresolved previous effects are represented in h and durable history.
5. A policy is a deterministic function of observable history; it cannot inspect h. Terminal safety is universal over compatible worlds.
6. Interaction legality is determined by observable state. If order matters beyond (B,A,U), retain the required protocol state/history eta and use s=(B,A,U,eta). Two states with different legal continuations must not share an exact memoization key.
7. For the certificate relaxation, ignore request-order/legality restrictions optimistically. Enforce them in policy search. Every cost is nonnegative.

These restrictions are part of the theorem, not details to remove later without a new proof.

## 4. Reduction to a monotone acquisition certificate

Fix state s and an actual world h in B. For a set S of remaining interactions, define:

    B_h(S) = {w in B : o_e(w)=o_e(h) for all e in S}
    Abar(S) = A union union_{e in S, e is a request} G_e

G_e is the proposal's optimistic grant set. Define:

    C_h(S)=1 iff there exists p such that
       F(p,w,Abar(S)) holds for every w in B_h(S).

This is an optimistic acquisition certificate, not necessarily an executable policy. It ignores response refusal when forming Abar, interaction ordering and how to find S without knowing h.

**Lemma 1 (monotonicity).** If S is contained in T and C_h(S)=1, then C_h(T)=1.

Proof: compatible worlds shrink, B_h(T) is contained in B_h(S), while optimistic grants grow. The same p remains valid by grant monotonicity. QED.

For every initial conflict K containing h, let D(K,h) and R(K) be as in the proposal. At binary x, writing S={e:x_e=1}, JRC enforces the Boolean condition:

    OR_{e in D(K,h)} x_e
       OR OR_{R in R(K)} (AND_{e in R} x_e).

The z variables with z<=x and sum z + sum distinguishing x >=1 are the usual extended linearization of this expression. There is no new cut-generation principle in this syntax.

**Theorem 1 (all-conflicts equivalence).** Suppose every initial conflict K containing h and every minimal optimistic repair package is included. For binary x, some feasible z exist if and only if C_h(S)=1.

Proof, forward: set K=B_h(S). If K was not initially a conflict, a common completion already existed under A and remains valid. Otherwise, no interaction in S distinguishes h from any member of K, by definition of B_h(S). The corresponding resolver condition must therefore be satisfied by an entire repair package R contained in S. A common p under that package remains valid under Abar(S).

Proof, reverse: assume C_h(S)=1 and take any initial conflict K containing h. If K contains a world outside B_h(S), some selected interaction distinguishes that world from h, satisfying the distinguishing disjunct. Otherwise K is contained in B_h(S). The certificate's common p works on K under Abar(S), so finite minimality gives an R contained in S in R(K), satisfying a repair disjunct. This holds for every K. QED.

Thus the binary JRC problem is a minimum-cost monotone witness/acquisition-certificate problem. The LP is a relaxation of that problem. Missing conflicts weaken the relaxation. Complete conflict enumeration is not a claim of efficient generation.

**Outcome-aware strengthening.** For fixed h, replace G_e by the actual grant set G_e(h) returned by that world's response and define R_h(K) accordingly. The same argument gives an exact certificate interpretation using the observed response on the h-path. This remains a hindsight certificate: legality and nonanticipativity are still relaxed. Actual policy search must branch on the response before using its grants. Do not assume raw LP bounds are monotonically ordered merely because their integer certificate predicates are ordered; changing a DNF's package representation can change the weakness of its linearization.

## 5. Admissibility, corrected at the state boundary

Let OPT(s) be the optimal worst-case remaining cost of a successful legal policy, and let LP_h(s) be any valid JRC relaxation using a sound conflict family and complete or optimistic repair alternatives.

**Theorem 2 (admissibility).** max_h LP_h(s) <= OPT(s).

Proof: fix any successful legal policy pi and world h. Let S_h be its remaining purchases on that path. If a conflict K is never distinguished on that path, all its worlds receive the same complete observations, follow the same policy decisions, obtain identical observed grants and reach the same terminal p. The purchased requests therefore contain a minimal optimistic repair package for K. Otherwise the path contains a distinguishing interaction. Its binary purchases satisfy all constraints, so LP_h(s) <= cost(pi,h). Therefore max_h LP_h(s) <= max_h cost(pi,h). Minimize the right side over successful policies. QED.

The expected-cost statement sum_h Pr(h|s) LP_h(s) <= OPT_expected(s) follows by summing the path inequalities. It requires a declared posterior but not independence of worlds. It does not equate the expected-cost and minimax objectives.

No successful policy means OPT is infinity. This theorem does not justify treating a timeout/HOLD as successful zero-cost completion. A returned incumbent needs validation of every modeled response branch.

## 6. Unbounded weakness of the original LP

There is one world and no informative query. There are approval requests g,a_1,...,a_m. Request g costs one; all a_i cost zero. Each always succeeds. Terminal plan p_i requires exactly grants g and a_i. Consequently the minimal repair packages are precisely:

    {g,a_1}, ..., {g,a_m}.

The only conflict is the singleton world. The true minimum certificate and policy cost are both one, since every completion requires g.

The original JRC LP admits:

    x_g=1/m, x_a_i=1/m, z_i=1/m for every i.

Its objective is 1/m. Conversely sum_i z_i>=1 and z_i<=x_g imply m*x_g>=1, so the LP optimum is exactly 1/m. The integrality gap is m and is unbounded.

This is not caused by duplicate packages: all m packages are distinct and inclusion-minimal. If strictly positive costs are required, set cost(a_i)=1/m^2. The displayed fractional objective is 1/m+1/m^2 while the integral optimum is 1+1/m^2, so the gap still grows without bound.

The missing implication is obvious at the Boolean level: g is mandatory. The original LP allows its mass to be reused across alternative packages. Calling that LP a strong joint bound was premature.

## 7. Stronger formulation: established disjunctive hull

For one conflict, let T range over all distinguishing singleton terms and all repair terms, removing redundant supersets if desired. Introduce lambda_T>=0 with:

    sum_T lambda_T = 1
    sum_{T:e in T} lambda_T <= x_e  for every interaction e
    0 <= x_e <= 1.

**Theorem 3 (local ideality).** Its projection is the convex hull of the binary assignments satisfying that single monotone disjunction.

Proof, necessity: represent x as a mixture of satisfying binary assignments. Choose one satisfied term in each assignment and aggregate their mixture weights into lambda. Every term-required coordinate is at most the corresponding coordinate of x.

Proof, sufficiency: sample T with probabilities lambda and set its required coordinates to one. Their initial marginal vector is y_e=sum_{T:e in T}lambda_T, with y<=x. For every e with y_e<1, turn on an otherwise absent coordinate with probability (x_e-y_e)/(1-y_e). Required coordinates remain one, every sampled vector still satisfies its chosen term, and its marginal is exactly x. If y_e=1 then x_e=1 already. Thus x is a convex combination of satisfying binary assignments. QED.

This formulation dominates the original per-package z<=x LP: choose z_R=lambda_R; distinguishing x values dominate the corresponding singleton lambda values. It is strictly stronger in the mandatory-g example, where it forces x_g>=sum_i lambda_i=1.

This is a standard disjunctive-hull construction, not a new result to claim. Intersecting the hulls of individual conflicts does not generally give the hull of their conjunction. The theorem is local ideality, not global integrality.

**Generation limitation.** In one known world, let one completion require all grants in a universe, with each approval request granting a subset. Finding its cheapest repair package is weighted set cover. Therefore even this restricted package-pricing problem is NP-hard. Enumerating all packages can be exponential. A restricted-column minimization LP can overestimate the true relaxation optimum; it is not an admissible bound until pricing/dual feasibility is certified. A generator cannot claim efficiency while hiding that cost in an oracle.

## 8. A perfect hindsight certificate still does not solve policy search

Let H={1,...,m}, m>=3. All permissions already exist. Plan p_i is valid only in world i. Test t_i costs one and answers yes exactly in world i. There are no other tests.

In each actual world i, the hindsight certificate {t_i} costs one and proves its plan. Thus the maximum minimum-certificate cost is one. Nevertheless any deterministic identifying policy has a branch containing at least m-1 negative tests before it can identify the last remaining world; sequential testing achieves that bound. The minimax policy optimum is m-1.

The policy/certificate gap is therefore m-1 even with an exact certificate optimizer. This is the classical search-versus-certificate phenomenon, not an original theorem claim. It explains why strengthening a certificate LP alone cannot yield a constant-factor policy guarantee for arbitrary instances. Nonanticipativity matters.

## 9. Exact search theorem, with no novelty attribution

Use a sufficient observable state s including eta when needed. Terminal states have value zero. Otherwise:

    V(s) = min over legal unused e of [c(e)+max over possible o of V(s_e,o)].

An exhausted nonterminal state has value infinity. Each successor consumes an unused interaction. Backward induction on the number remaining proves finite evaluation exact; the induction hypothesis applies to every possible response, and the policy chooses an interaction before its response is known. Admissible bounds preserve optimality only when used within correct AND/OR bound propagation against validated policy incumbents.

This strengthens the original argument by specifying full observations, history-sensitive legality, denied branches, and state sufficiency. It is standard finite-horizon planning reasoning, not a new search algorithm.

## 10. What is resolved and what remains

Resolved:

- The present JRC algebra is an existing disjunctive/certificate construction, not a defensible standalone original algorithm.
- All-conflicts binary equivalence and admissibility hold under the stated restrictions.
- The original LP has an unbounded weakness; a standard local hull repairs that example.
- Repair generation can itself be hard, and even perfect certificates may poorly bound adaptive policy cost.

Not established:

- An identical consent-workflow application paper, or absence of one anywhere.
- A new implicit representation, certified efficient separator or bound exploiting nonanticipativity beyond known methods.
- Empirical superiority, publication readiness, a general approximation ratio or correctness under arbitrary concurrent changes.

Recommendation: retire the JRC novelty label. Proceed, if desired, with the [public-benchmark pipeline study](PIPELINE-COMPARISON-PROTOCOL.md) as an independently testable systems contribution. If the supervisor specifically requires a new algorithm, that requirement is still unmet; a useful pipeline and strong benchmark scores do not automatically meet it.
