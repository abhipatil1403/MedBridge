# Broader research screen: shared-evidence robust risk certification

**Subsequent audit:** [WITNESS-REPAIR-NOVELTY-AUDIT.md](WITNESS-REPAIR-NOVELTY-AUDIT.md) validates the restricted certificate but rejects it as a defensible new optimization certificate. It identifies classical primal/dual and RCR precedents, proves restricted-master domination, and gives an optimal-relaxation witness whose repair returns L=0 while R*=1. Retain this proposal as research history, not as an established originality claim.

Date: 11 December 2026. Research proposal and mathematical derivations only. No application code, experiments, dependencies, migrations or deployment. Numerical values below are an analytically constructed example, not benchmark results. Proofs are not machine checked.

## 1. Recommendation and novelty status

Investigate **anytime, correlation-robust risk certification for policy formulas that reuse the same uncertain evidence**. This is a different problem from choosing or updating a recovery policy: its output is a certified interval for one declared violation probability, not a plan.

There is now a concrete candidate algorithm: relax equality between repeated occurrences of a primitive fact, solve a tree-local marginal LP, extract a sparse global witness, repair the witness to restore primitive-fact identity, and refine selected equality groups until the bound gap is small enough.

The proposed research contribution is the **specific feasible-witness extraction/repair certificate in the marginal-ambiguity setting, coupled to selective equality restoration**. Variable splitting, LP probability bounds, junction-tree consistency, coupling inequalities and relax/recover inference are established. Their combination here is a candidate, not a certified first-in-the-literature algorithm. A full comparison with older probabilistic-logic and RCR methods is still a novelty gate.

Do not say that we invented correlated verification, risk-based authorization, probabilistic logic or anytime inference. Do not implement a claimed invention until the narrowly stated contribution survives that gate.

## 2. Other pipeline directions screened

| Pipeline problem | Close prior work | Screening decision |
|---|---|---|
| General timeout recovery and verification-guided continuation | [Evidence-Guided Recovery, October 2026 preprint](https://arxiv.org/abs/2610.41453), [MedToolFault/MedGuard, October 2026 preprint](https://arxiv.org/abs/2611.09942) | Already close to our workflow. Generic retry/verify/replan is not a new algorithm. These papers also provide useful later system comparisons. |
| Batch human review under deadlines | [Learning-Augmented Nonclairvoyant JRP with Deadlines, ICALP 2026](https://drops.dagstuhl.de/storage/00lipics/lipics-vol374-icalp2026/html/LIPIcs.ICALP.2026.77/LIPIcs.ICALP.2026.77.html) | Online batching/deadline prediction is a mature optimization problem. Approval terminology does not establish novelty. |
| Preserve important facts during context compression | [Governance Decay, June 2026 preprint](https://arxiv.org/abs/2606.22528), [Counterfactual Continuation Compression, September 2026 preprint](https://arxiv.org/abs/2609.36526), [ProofKV, submitted 9 December 2026](https://arxiv.org/abs/2612.14415) | Preserving constraints or complete evidence chains already has close work. Not selected on a generic "keep critical context" claim. |
| Cost-aware verifier scheduling | [Strategic Verification/BAVAR](https://www.mdpi.com/2673-6470/6/4/95), [CAVEAT September 2026 preprint record](https://doi.org/10.21203/rs.3.rs-11035327/v1) | Adaptive scheduling and correlated-verifier allocation are already studied. CAVEAT full text was not accessible in this review; the title/abstract alone already prevents claiming that general idea as ours. |
| Shared-evidence worst-case risk calculation | [Efficient and Sound Probabilistic Verification for AI Agents, June 2026 preprint](https://arxiv.org/html/2606.20510v1) | A strong direct comparator: exact global-state optimization and an SDP relaxation. A new solver/certificate for this computational problem is worth investigating, provided it exceeds classical probabilistic-logic machinery. |

This is a targeted cross-field screen, not a systematic review or a guarantee that no matching algorithm exists.

## 3. Product problem

Several pipeline checks can depend on one primitive observation: for example, a report-scope classifier result is reused in both the upload and message paths. Treating those occurrences as independent can give an incorrect global probability. Treating every check as perfectly correlated can also be unnecessarily conservative.

We want the tightest worst-case bound consistent with declared marginal intervals, without assuming independence. This may help allocate verification/escalation effort or explain uncertainty before an external action.

Exact authenticated user approval, consumed grants and authoritative operation receipts remain deterministic obligations. A probability estimate is not a substitute for obtaining permission or establishing a remote effect. The proposed algorithm computes uncertainty in a declared predicate model; it does not provide clinical risk predictions or an exactly-once guarantee.

## 4. Formal problem

Input is an explicitly represented Boolean formula tree F of size n. Its leaves are occurrences of q primitive Boolean facts X_1,...,X_q. A primitive may occur at several leaves. Binary AND/OR and unary NOT gates are allowed. The same primitive ID means the SAME random event, not merely two similar LLM calls. Different calls are different primitives even if strongly correlated.

For each primitive, assume a justified interval:

    l_i <= Pr(X_i=1) <= u_i.

No joint independence, covariance signs or pairwise probabilities are assumed. The ambiguity set M contains ALL joint distributions on {0,1}^q satisfying those intervals. Define:

    R* = sup over mu in M of Pr_mu(F(X)=1).

The output is a validated [L,U] with L<=R*<=U, ideally to a requested additive precision epsilon or a declared decision threshold tau.

This is classical probabilistic entailment/DRO at the problem level. The new work would have to be in the algorithm and certificate, not this definition. Intervals must be simultaneously justified for the queried context; model-generated confidence numbers do not establish them. If learned intervals have joint coverage 1-alpha, the probability-bound guarantee is conditional on their validity event, with that coverage explicitly reported.

The formula-tree representation matters: unrolling a compact DAG can be exponential. Input conversion time and the unrolled size must be charged, or a separately proved DAG algorithm is needed. Do not hide that cost in n.

## 5. Closest algorithmic prior work

| Method | Existing idea and relevant distinction |
|---|---|
| [Probabilistic-logic LP framework](https://johnhooker.tepper.cmu.edu/LPframeworkForLogicsOfUncertainty.pdf), [Models and Algorithms for Probabilistic and Bayesian Logic, IJCAI 1995](https://ijcai.org/proceedings/1995/239) | Optimizing distributions over Boolean worlds and using column generation are old. Exact global-state LP and LP-plus-pricing belong among the baselines. |
| [Efficient and Sound Probabilistic Verification for AI Agents](https://arxiv.org/html/2606.20510v1) | Uses exact state measures and a second-moment SDP relaxation for agent-policy risk, including correlation annotations. Our initial theorem covers only the common marginal-only setting; do not compare our weaker input model against their richer one and claim superiority. |
| [Gatterbauer and Suciu, Oblivious Bounds on the Probability of Boolean Functions](https://gatterbauer.name/download/tods2014_Dissociation.pdf) | Dissociation splits repeated variables and bounds Boolean probabilities in its stated probabilistic setting. Its known independence/factorization assumptions cannot be silently imported into arbitrary-correlation DRO. Nor can variable splitting itself be claimed as new. |
| [Choi and Darwiche, RCR/dual decomposition](https://arxiv.org/html/1504.01173v1) | Relax equivalences, compensate and selectively recover them to improve inference. This is the closest algorithmic family. Our candidate must demonstrate that its ambiguity-feasible primal witness and interval certificate are not a direct restatement of an existing RCR construction. |
| [Forouzan and Ihler, Incremental Region Selection, UAI 2015](https://www.auai.org/uai2015/proceedings/papers/57.pdf) | Adaptive recovery/region selection to tighten inference bounds is established. Disagreement-based selection alone is insufficient novelty. |

The current review did not identify the exact witness-repair interval below in these accessible sources. That absence is not a positive originality proof; alternate terminology and older imprecise-probability work require further checking before a publication claim.

## 6. Candidate algorithm: witness-repaired robust verification

### 6.1 Initial relaxation

Replace every leaf occurrence by its own clone Y_(i,j). Keep the original gate tree, and give EVERY clone of X_i the interval [l_i,u_i]. Initially, clones of one primitive need not agree.

Use one local probability table per binary gate over (parent,child1,child2), supported only on truth-table-consistent rows. Enforce equality of neighboring variable marginals and normalization, and impose leaf intervals. Maximize the root's true probability.

Because the factor graph is a tree, local consistency can be glued into a global distribution Q over all cloned variables and gate values. Therefore this LP computes the exact maximum for the CLONED relaxation, U_empty. It does not compute the original risk unless clone identities are restored. No independence of the real facts is assumed.

Gate LPs, tree gluing and marginal polytopes are established tools. This is a baseline building block, not our claimed invention.

### 6.2 Extract a sparse relaxed witness

Construct an actual finite-support Q from feasible local tables. At a tree edge, couple the two component distributions conditional on their shared Boolean separator. A greedy transport coupling merges their weighted atoms without a Cartesian-product expansion. Zero-mass separator values require no conditional division.

For each separator value, a coupling between r and s atoms needs at most r+s-1 positive cells. Repeated tree gluing consequently admits support bounded by the sum of local support sizes, O(n) for fixed-arity gates. Store the resulting atoms and weights explicitly; conservative construction/evaluation costs are polynomial, potentially cubic with straightforward assignment copying. Do not claim linear total time merely because the gate LP has O(n) variables.

Choosing a sparse coupling is deliberate. A maximum-entropy tree factorization could have exponential support, making later exact repaired-risk evaluation expensive. The sparse witness avoids that particular hidden cost.

### 6.3 Repair primitive identity and obtain a primal bound

For each primitive i choose a fixed canonical occurrence r(i). In every atom of Q, set the original variable X_i to that occurrence's value Y_(i,r(i)); then evaluate the ORIGINAL F on that q-bit vector. Keep the atom's probability. This defines a repaired distribution mu_Q on original primitives.

The repaired marginal for X_i is the canonical clone's marginal, so it remains in [l_i,u_i]. Consequently mu_Q is feasible for M. Set:

    L_Q = Pr_mu_Q(F(X)=1).

This is a lower bound on the WORST-CASE risk R*, not a lower bound on the actual deployed failure frequency. An explicit feasible adverse distribution is a witness that the risk bound cannot be smaller than L_Q.

The candidate contribution to scrutinize is extracting this ambiguity-feasible witness cheaply from the relaxed gate solution and using it to certify a two-sided interval during equality restoration. It is not a claim that LP rounding, coupling or primal bounds are new.

### 6.4 Selective equality restoration

Let S be the set of repeated primitive IDs whose clones must agree. Represent their common values by slices a in {0,1}^S. Each slice has mass z_a. Within a slice, all occurrences of a restored primitive are clamped to a_i. Remaining un-restored occurrences remain distinct leaves.

Use the same tree-local tables in each slice, scaled by z_a. Marginal bounds are imposed ACROSS all slices, not separately within each conditional slice. In particular:

    sum_a z_a=1
    l_i <= sum_{a:a_i=1} z_a <= u_i       for restored i

For an un-restored clone, sum its true mass across slices and constrain that sum to [l_i,u_i]. Do not constrain conditional marginals to unconditional intervals; that would solve a different problem.

This LP is exact for the clone model with the identities in S enforced. Extract its sparse slice witnesses, repair the remaining primitive identities, and retain the best feasible lower bound obtained so far.

For selecting another identity, compute from the current sparse witness the mass on which that primitive's clones disagree, and optionally the mass on which repairing that identity alone changes the root. Divide a candidate score by the measured/estimated additional LP size. Compare this heuristic with random, occurrence-count and min-fill/cutset choices. A zero one-at-a-time score does NOT prove zero joint benefit; if the interval is still open, use a deterministic unused-identity fallback.

The selection heuristic has no optimality or approximation-ratio claim. Soundness must not depend on choosing a good identity.

## 7. Proofs for the declared model

### Theorem 1: relaxed upper bound

Every distribution mu in M embeds into the clone model by setting all clones of X_i equal to X_i and using deterministic gate values. It satisfies local tables, marginal bounds and every selected equality. Therefore its objective is feasible in every relaxation, giving R*<=U_S. QED.

### Theorem 2: sparse tree gluing

Suppose two finite component distributions agree on their shared separator marginal. For each separator value, couple their atom masses with a transport plan. The combined assignments are consistent on the separator and preserve BOTH component distributions. Iterating over a tree gives a global distribution with all specified local tables. Using a basic greedy transport coupling increases support additively rather than multiplicatively. Fixed-arity local tables therefore yield O(n) atoms per slice. QED.

This is a standard junction-tree/coupling argument. Its role is to justify efficient explicit witness extraction without assuming independence in the underlying ambiguous distribution.

### Theorem 3: feasible repaired lower bound

For each i, Pr_mu_Q(X_i=1)=Pr_Q(Y_(i,r(i))=1), which lies in [l_i,u_i]. These are the entire ambiguity constraints in this initial model, hence mu_Q belongs to M. Evaluating F on its finite atoms gives L_Q<=R*. QED.

Adding covariance constraints, support exclusions or conditional probability constraints would break this simple feasibility proof unless repair also preserves them. Such extensions are outside the initial theorem.

### Theorem 4: disagreement certificate

Let D_i be the event that not all clones of primitive i agree under Q. On the complement of union_i D_i, evaluating the cloned formula and the repaired original formula gives the same result. Hence, with q_Q=Pr_Q(F_clone=1):

    |q_Q-L_Q| <= Pr_Q(union_i D_i) <= sum_i Pr_Q(D_i).

This follows from the coupling/event-difference inequality and the union bound, both established facts. The exact repaired L_Q can be stronger than using q_Q minus the summed disagreements. It is available because Q has explicit sparse support.

### Theorem 5: monotone upper bounds and finite exactness

If S is contained in T, the clone models satisfy more almost-sure equality constraints under T. Thus their feasible distribution sets are nested and U_T<=U_S. Retaining max of all feasible repaired lower bounds makes the reported lower bound nondecreasing.

After all k repeated primitive identities are restored, every feasible clone distribution corresponds to an original distribution in M, and every original distribution embeds. Therefore U_all=R*. Its repaired witness does not change the root, so L_all=U_all. An algorithm restoring an unused identity whenever it cannot stop terminates after at most k restorations, regardless of heuristic quality. QED.

This does not prove polynomial runtime in k: a slice formulation has O(2^|S| n) size. Cutset conditioning is established; the candidate must demonstrate useful early certificates before full restoration, not advertise this size bound as a new complexity breakthrough.

### Numerical certificate requirement

With floating-point solvers, use a checked feasible dual to obtain an outward-rounded upper bound Ubar and validated nonnegative primal tables/witness weights for a lower bound L. Then L<=R*<=Ubar. The certificate gap includes solver error as well as relaxation error. Never treat a time-limited maximization primal objective as an upper bound.

At requested tolerance epsilon, stop only when Ubar-L<=epsilon, or return the unresolved interval after the budget expires. For a declared risk threshold tau, Ubar<=tau certifies the modeled upper-risk requirement. L>tau proves the worst-case risk exceeds the threshold, not that an actual violation has happened. A straddling interval is inconclusive.

## 8. Worked example: shared identity matters

Let:

    F = (X AND A) OR (X AND B)
    Pr(X)=0.1, Pr(A)=Pr(B)=0.5

Since F implies X, R*<=0.1, and that value is achievable by aligning X with an A-true world. Hence R*=0.1. Assuming all three facts independent instead gives 0.075, an underestimate of the worst-case risk.

Clone the two X occurrences to X1,X2. The relaxation can achieve risk 0.2 using these atoms:

| Mass | X1 | X2 | A | B |
|---|---|---|---|---|
| 0.1 | 1 | 0 | 1 | 0 |
| 0.1 | 0 | 1 | 0 | 1 |
| 0.4 | 0 | 0 | 1 | 0 |
| 0.4 | 0 | 0 | 0 | 1 |

All clone/leaf marginals match the inputs. The two disjuncts have probability at most 0.1 each, so 0.2 is also an upper bound and is the exact clone-relaxation optimum.

Choosing X=X1 repairs the witness to original risk 0.1. We obtain [0.1,0.2] before any restoration. Restoring the single X identity gives [0.1,0.1]. This is an analytic sanity example, not evidence of better runtime than an SDP or existing inference method.

## 9. Strong baselines and what each comparison means

| Baseline | Required comparison |
|---|---|
| Exact global-state probability LP | Small q: independently enumerate 2^q worlds. Verify risk, every returned interval and repaired-witness marginal constraints. |
| Exact LP with SAT/MaxSAT column generation | Classical scalable probabilistic-logic comparator, with pricing and certificate costs included. Do not use exponential enumeration as the only exact baseline. |
| The 2026 agent-verification SDP | Same formula, marginal intervals and NO additional pairwise annotations for the initial matched track. Count setup, solve and numerical certificate checking. |
| Full cutset/tree-local slice LP | Same exact formulation with all identities restored. Isolate whether adaptive early stopping helps. |
| RCR/region-recovery-style ordering adapted to the same DRO relaxation | Same LP engine and witness machinery; compare selection policies without attributing generic recovery to us. Document adaptation and avoid importing incompatible fixed-factorization guarantees. |
| Generic junction-tree/local-marginal relaxations | Match decomposition budgets; compare equal model sizes and solver times. |
| Independent Monte Carlo; interval union bounds | Cheap references. Independence is not sound for this ambiguity model, so it cannot be the principal strong baseline. |

Ablations: remove witness repair, use the disagreement-only lower bound, vary canonical occurrence selection and sparse coupling order, disable adaptive restoration, and use random/occurrence/min-fill restoration with the identical backend. This reveals whether gains come from our proposed certificate construction or a favorable refinement heuristic.

## 10. Experiment design before implementation

### Mathematical/oracle track

Generate small AND/OR/NOT formula trees with repeated primitive IDs and fixed interval rational endpoints. Compare all intervals to independent global-state LP optima. Include read-once formulas, alias contradictions, high overlap, no overlap, extreme probabilities, loose intervals and constants. Correlations are adversarial rather than sampled under an assumed independence law.

Hold out entire formula/overlap families. Vary n, q, number of repeated identities k, occurrence counts and the gap between cheap relaxations and exact risk. Include adversarial families where the repaired lower bound remains weak and where sparse-coupling choices yield poor witnesses.

Report interval containment errors, witness-feasibility errors, exact-risk agreement, certified gap over time, time to epsilon, time to certify a threshold, timeout/unknown rate, peak memory, witness support size and solver/setup/checking costs. First solve and all refinements count. Do not compare solved-only timing medians as aggregate speedups.

### Pipeline before/after track

Freeze the same agent, action proposals, primitive uncertainty inputs, trusted authority guard and task initial states. Compare the existing risk calculation, reproduced matched SDP and candidate engine. Do not improve the model or calibration only in the after condition.

Primary before/after metrics: fraction of thresholds decided within a fixed compute budget; inconclusive/escalation rate at a common soundness requirement; risk-engine p50/p95 latency and memory; and closed-loop safe completion, blocked legitimate work, verification calls and total tokens. More permissions are not automatically better, and a lower estimated risk is not automatically more accurate.

Use an independent simulator/state evaluator for actual effects, distinct from this risk engine. AgentDojo can supply a public task/security substrate, but adding probabilistic fact annotations creates an extended track unless its official protocol already supplies them. Keep official unchanged scores and custom probabilistic results separate. No clinical benefit claim follows from synthetic error bounds.

No algorithm result exists yet. Local formula/oracle evaluation can be API-free; paid agent comparisons require a separately budgeted stage and are not being run now.

## 11. What would constitute a defensible contribution

A potential algorithmic paper claim would be:

> We introduce a feasible-witness repair scheme for marginal-ambiguity policy verification, producing certified two-sided risk intervals from a tractable equality-relaxed model and driving selective restoration of shared predicate identities. We prove feasibility, sound bounds and finite exact convergence, and characterize when this achieves better certified-gap/time trade-offs than exact probabilistic-logic LP, moment SDP and matched recovery strategies.

This is a proposed claim, NOT a current finding. The new part, if substantiated, is the particular ambiguity-feasible certificate construction and its effective algorithmic use. A new name for RCR is not enough.

Reject the novelty claim if existing RCR, imprecise-probability or probabilistic-logic methods already give the same repaired witness/certificate under the same assumptions. Reject the practical claim if paired comparisons show no useful certificate/time advantage after extraction and validation overhead. Keep negative cases and richer-model limitations in the report.

Compared with the failed policy-update direction, this candidate offers a different computational task, a direct recent strong baseline, and an explicit primal/dual certificate to test. It still requires an originality audit before implementation as a claimed invention.
