# Witness-repair certificate: prior-work audit and strengthened proofs

Date: 11 December 2026. Documentation and mathematical analysis only. No implementation code, numerical solver run, benchmark evaluation or deployment. Constructed examples are exact analytical examples, not measured performance. Proofs are not machine checked.

This audits [the candidate proposal](PIPELINE-RISK-RESEARCH-CANDIDATE.md).

## 1. Verdict

**The certificate is valid for the declared marginal-only ambiguity model, but is not defensible as a new optimization certificate.** It is a feasible-primal/relaxation-upper-bound sandwich for a classical probability LP. The repair is one way to generate a feasible adverse distribution. Recovering equality constraints and monitoring bound gaps also have substantial prior art.

The accessible sources inspected do not establish that a paper has published the identical sparse-glue/canonical-repair implementation verbatim. Do not turn that absence into a novelty claim, and do not inaccurately say RCR already solves precisely the same marginal-ambiguity model. The grounded conclusion is narrower: the claimed certificate mechanism follows from established primal feasibility, tree marginal gluing and coupling; the proposed method has no demonstrated new bound-strength, complexity or optimization guarantee.

A useful mathematical negative result is added below: an allowed optimal relaxed witness can repair to zero when the exact worst-case risk is one. The existing method therefore has no useful worst-case certificate-gap guarantee without further work.

**Recommendation: do not implement it as the project's claimed new algorithm.** It can remain a reference heuristic if a future study justifies it independently of novelty.

## 2. Primary-source comparison

| Source | Established result relevant to the certificate | Accurate boundary |
|---|---|---|
| [Andersen and Hooker, A linear programming framework for logics of uncertainty, Decision Support Systems 16 (1996), 39-53](https://johnhooker.tepper.cmu.edu/LPframeworkForLogicsOfUncertainty.pdf), especially Section 3 | Probability mass over worlds, interval constraints, max/min query objectives and restricted-column LP with pricing. | Our repaired model is a feasible probability vector for this established LP framework. Reoptimizing its world weights is an ordinary restricted master and weakly improves our lower bound. |
| [Hansen, Jaumard, Nguetsé and de Aragão, Models and Algorithms for Probabilistic and Bayesian Logic, IJCAI 1995](https://ijcai.org/proceedings/1995/239) | Survey and algorithms for probabilistic entailment, LP models and column generation, including Hailperin's earlier bounds. | Tight risk optimization over marginally constrained worlds is not a newly formulated computational problem. |
| [Fagin, Halpern and Megiddo, A Logic for Reasoning about Probabilities, Information and Computation 87 (1990), 78-128](https://s3.us.cloud-object-storage.appdomain.cloud/res-files/500-infcom90.pdf) | Small-model arguments from sparse solutions of linear constraints. | Sparse probability witnesses are classical. The q+1 bound derived below is an elementary specialization, not a newly discovered theorem. |
| [Choi and Darwiche, Dual Decomposition from the Perspective of Relax, Compensate and then Recover, 2015](https://arxiv.org/html/1504.01173v1), Sections 3 and 5 | Relax equivalences, compensate, selectively recover, and maintain upper/lower objectives. The recovery heuristics include evaluating recovery impact. | Their main objects are graphical-model inference/MPE and compensation, not our exact marginal-interval risk LP. The architecture and anytime-gap logic cannot be claimed as ours, but an assertion that the full algorithms are identical would be too strong. |
| [Gatterbauer and Suciu, Oblivious Bounds on the Probability of Boolean Functions, TODS 39(1), 2014](https://gatterbauer.name/download/tods2014_Dissociation.pdf) | Bounds from dissociating repeated variables and assigning clone probabilities; extensive relation to splitting/renaming and RCR. | Our clone variables are NOT assumed independent. Their dissociation bounds cannot simply be relabeled as our DRO bounds. This difference alone does not establish a new certificate. |
| [Forouzan and Ihler, Incremental Region Selection for Mini-bucket Elimination Bounds, UAI 2015](https://www.auai.org/uai2015/proceedings/papers/57.pdf) | Adaptive refinement/region selection for inference bounds. | Selecting which equality to restore by apparent impact is not a fresh algorithmic principle. |
| [Solko-Breslin et al., Efficient and Sound Probabilistic Verification for AI Agents, June 2026 preprint](https://arxiv.org/html/2606.20510v1) | Exact optimization over state measures and a sound moment SDP for policy-risk bounds, with optional dependence annotations. | Our initial repaired-witness proof supports only marginal intervals. It cannot be advertised as a full substitute for their annotated correlation model. |

This is a focused audit, not an exhaustive systematic review. The conclusion does not rely on paper titles alone; the LP formulation, restricted-column method, RCR relaxation/recovery discussion and dissociation assumptions were checked in the primary texts.

## 3. Exact formulation and classical certificate

Let X contain q Boolean primitives, and let F be the declared Boolean violation formula. For every world x in {0,1}^q define f_x=F(x). Let p_x be its probability mass. The marginal-only robust risk is the LP:

    maximize   sum_x f_x p_x
    subject to sum_x p_x=1, p_x>=0
               l_i <= sum_x x_i p_x <= u_i, for i=1,...,q.

Assume 0<=l_i<=u_i<=1. The feasible set is nonempty: choosing any marginals in their intervals and a product distribution supplies one feasible distribution, although independence is NOT required of the optimizer. The optimum R* exists because the feasible set is a closed subset of the finite probability simplex.

A standard dual is:

    minimize   a + sum_i (u_i b_i - l_i c_i)
    subject to a + sum_i (b_i-c_i)x_i >= f_x, for EVERY world x
               b_i>=0, c_i>=0, a free.

**Proposition 1 (classical sandwich).** Any feasible probability vector p gives L=sum_x f_x p_x<=R*. Any feasible dual gives R*<=U=a+sum_i(u_i b_i-l_i c_i). Consequently L<=R*<=U.

Proof: these are primal and dual feasible objectives for the same maximization LP. Equivalently, multiply each dual world inequality by p_x, sum, and use the marginal bounds. Finite LP strong duality gives equality at optimal primal/dual solutions. QED.

This is exactly what the candidate certificate supplies: a repaired primal distribution and an upper bound from a larger clone-feasible set. It is not a new kind of probability certificate.

Terminology: L is a lower bound on the SUPREMUM R*. It is not the lower probability inf_mu Pr_mu(F), and not a lower bound on the real deployed failure frequency.

## 4. What the clone/tree relaxation really guarantees

Give each occurrence of primitive X_i its own clone Y_(i,j), with the same interval [l_i,u_i]. Preserve every Boolean gate's exact truth table. A set S of primitive identities can be restored by requiring all their clones to agree almost surely.

Let M_S be the global distributions on clones satisfying these interval, gate and selected-equality constraints. Define U_S as the maximum root-true probability over M_S.

**Proposition 2.** R*<=U_S, and S contained in T implies U_T<=U_S.

Proof: every original distribution embeds by setting all clones equal to their primitive; therefore it belongs to every M_S with the same root probability. Also M_T is contained in M_S, so its maximum cannot increase. QED.

For S empty, tree-local gate tables with matching separator marginals describe root and leaf marginals of some global clone distribution. For nonempty S, condition on ALL assignments to restored primitives and use scaled local tables in each slice. Global marginal bounds apply after summing across slices. Local consistency within each conditional tree plus a slice mixture gives exactly M_S for this objective and constraint set.

The need for all assignments is real: O(2^|S| n) table size is a cutset-conditioning cost, not a polynomial algorithm in |S|. A formula-DAG unrolling cost is also real and cannot be omitted.

## 5. Strengthened sparse-gluing proof

Consider two already valid finite distributions P_A and P_B on variable sets A and B whose intersection is a single Boolean separator Z. Assume their Z marginals agree. Group atoms by Z=z. In each positive-mass group, their atom weights have the same total mass. A greedy transport coupling pairs row and column masses using their minimum, removing at least one exhausted row/column each time.

If that group has r_z and s_z atoms, at most r_z+s_z-1 paired atoms are needed. The combined assignments agree on Z and preserve both original component distributions. Summing over the b positive separator values gives support at most r+s-b<=r+s-1. No conditional division is needed, and zero-mass groups are skipped.

**Proposition 3.** For a connected gate-factor tree with local table support sizes t_v, a global distribution preserving EVERY local table can be constructed with support at most:

    1 + sum_v (t_v-1).

Proof: begin with one table, attach tables one at a time along the factor tree, and apply the support bound above inductively. Separator consistency permits each attachment. Deterministic binary gates have at most four truth-table rows; unary gates at most two. The support is therefore O(n). A formula consisting of a single primitive with no gate has at most two atoms and is handled separately. QED.

This is a standard finite coupling/junction-tree construction. It proves polynomial-size explicit extraction, not a guarantee that a particular gluing choice will produce a useful repaired risk. Transport ties and coupling order affect the repaired distribution.

For rational local tables, finite additions/subtractions/minimum operations give an exact finite rational construction with polynomial bit growth relative to the supplied tables. Straightforward assignment copying can still make running time substantially larger than linear. In a slice model the support bound applies per positive-mass slice and is summed across slices.

## 6. Strengthened repair proof and error accounting

Choose for each primitive one canonical occurrence r(i), and define a deterministic repair map T(y)_i=y_(i,r(i)). For a valid global clone witness Q, define the pushforward:

    p_x = sum over y with T(y)=x of Q(y).

**Proposition 4.** p is feasible for the ORIGINAL marginal-only LP.

Proof: p is nonnegative and sums to one. Its i-th marginal equals Q(Y_(i,r(i))=1), which lies in [l_i,u_i]. These are all the original ambiguity constraints. QED.

Thus L_Q=sum_y Q(y)F(T(y)) is a standard feasible primal objective. Sparse Q permits direct evaluation; no independent sampling estimate is needed.

Let f_clone(y) be the relaxed gate root, q_Q its Q-probability, and D_i the event that some copies of primitive i disagree. If none of the D_i occurs, the repaired and cloned root agree. Therefore:

    |q_Q-L_Q| <= Q(union_i D_i) <= sum_i Q(D_i).

This is the ordinary coupling/event-difference inequality followed by a union bound. It is useful analysis, but not an original inequality.

If Ubar is a separately certified upper bound on U_S, then:

    Ubar-L_Q <= (Ubar-q_Q) + sum_i Q(D_i).

The first term includes relaxed optimization/numerical gap; the second bounds identity-repair loss. This is a guarantee only for feasible Q and a valid Ubar. A time-limited primal objective of a maximization LP is NOT an upper bound. Floating-point normalization/rounding must not silently make Q infeasible; use validated rational or rigorously enclosed certificates, or return unresolved.

### Extra constraints invalidate the simple repair argument

Suppose an extended model requires Pr(X=1)=Pr(Y=1)=1/2 and X,Y mutually exclusive. A repaired distribution assigning mass 1/2 each to (0,0) and (1,1) preserves both marginals but violates exclusivity. For F=X AND Y its probability is 1/2, whereas the constrained original maximum is zero.

Thus preserving marginals alone is insufficient with support restrictions, independence, covariance annotations, conditional probabilities or logical relationships between base facts. Do not generalize Proposition 4 to the richer 2026 SDP model without proving preservation of every added constraint.

## 7. The repaired witness can be useless despite an optimal relaxation

Use:

    F(X,Y,Z)=(X OR Y) AND (NOT X OR Z) AND (NOT Y OR NOT Z)
    Pr(X)=Pr(Y)=Pr(Z)=1/2.

The original distribution assigning mass 1/2 each to (1,0,1) and (0,1,0) makes F true always. Thus R*=1.

Clone the occurrences as:

    F_clone=(X1 OR Y1) AND (NOT X2 OR Z1) AND (NOT Y2 OR NOT Z2).

The following clone witness has all six marginals equal to 1/2:

| Mass | X1 | Y1 | X2 | Z1 | Y2 | Z2 |
|---|---|---|---|---|---|---|
| 1/2 | 1 | 0 | 0 | 0 | 0 | 1 |
| 1/2 | 0 | 1 | 1 | 1 | 1 | 0 |

All three clauses are true in both atoms, so q_Q=1. Because no probability exceeds one, this witness attains the exact cloned relaxation optimum U_empty=1. Its projected local tables can be glued to this same two-atom witness by permissible transport choices.

Choose the FIRST occurrence of each primitive as canonical: X=X1, Y=Y1, Z=Z1. The repaired atoms are (1,0,0) and (0,1,1). The former fails the second clause; the latter fails the third. Consequently L_Q=0 although R*=1 and the relaxation was solved optimally.

This counterexample does not disprove validity: [0,1] still contains R*. It disproves a guaranteed tight or useful interval from arbitrary sparse extraction/canonical repair, including the natural first-occurrence choice. No multiplicative quality guarantee for L_Q follows from the current construction. Selective restoration can eventually fix the gap but may require exponential work.

The proposal's favorable worked example must therefore not be treated as evidence of general bound strength.

## 8. Classical restricted-master domination

Let A be the set of original worlds produced by the repair, combining duplicates. Solve the classical original probability LP but allow positive weights only on A. Let its optimum be L_A.

**Proposition 5.** L_Q<=L_A<=R*.

Proof: the repaired weights form a feasible solution of this restricted master, so reoptimizing cannot lower its maximum. Every restricted-master solution also satisfies the full original LP, so its maximum cannot exceed R*. QED.

Therefore the exact proposed lower certificate is dominated by a standard LP on the very same generated worlds. Its possible advantage is only avoiding that small LP's cost; it is not a stronger general lower-bound method. A fair comparison must include this reweighting baseline and full column generation that adds improving worlds.

**Proposition 6 (classical sparse optimum).** The full marginal-only LP has an optimal distribution with at most q+1 positive-mass worlds; so does a feasible restricted master on A.

Proof: an optimum exists at an extreme point of the compact feasible polytope. If an extreme point has more than q+1 positive world weights, the corresponding columns (1,x_1,...,x_q) are linearly dependent. A nonzero perturbation in that nullspace preserves normalization and EVERY marginal. Small perturbations of both signs keep all positive weights nonnegative, preserve all interval inequalities, and express the point as a nontrivial midpoint of feasible points, contradicting extremality. QED.

Sparse-model existence does not make finding those worlds easy: there are 2^q candidates and pricing can be hard. But polynomial-size probability witnesses are not a new certificate property introduced by our gluing construction. If one additionally demands preserving an arbitrary prechosen objective exactly instead of reoptimizing, a separate objective row can change the generic support bound; do not conflate these statements.

## 9. What remains correct about restoration

Restoring more identities reduces the relaxed feasible set. Keeping the maximum of all validated repaired lower bounds makes the reported L nondecreasing. Restoring every repeated identity makes the clone model identical to the original model, hence exact LP solving gives L=U=R*. These statements are correct under the marginal-only input assumptions.

They are generic nested-relaxation and finite-recovery arguments. Neither proves a good restoration order, useful early stopping, polynomial runtime in the shared-fact count, or a gap/time advantage over RCR-style refinements, moment SDP or classical column generation.

## 10. Honest novelty conclusion

| Proposed claim | Audit result |
|---|---|
| The risk interval is sound | Yes, under the restricted model and validated arithmetic. |
| The repaired distribution is a new type of certificate | No: it is a classical feasible probability-LP witness. |
| Splitting/recovering repeated facts is new | No: strong RCR/dissociation/relaxation precedent. |
| Polynomial-size feasible witnesses are new | No: classical sparse LP/small-model results. |
| The disagreement inequality is new | No: coupling and union-bound reasoning. |
| The exact full implementation is proven identical to a named old algorithm | Not established by the reviewed sources; do not overstate this. |
| A genuinely new algorithmic advance is established | No. There is no new guaranteed strength/complexity result or demonstrated practical advantage. |

The remaining potentially authored artifact is a particular witness-generation heuristic for a marginal-ambiguity verifier. Its engineering usefulness can be studied, but that does not satisfy the supervisor's requirement for an established new algorithm. Do not manufacture novelty by adding a new name or by excluding classical restricted-master and recovery baselines.

No implementation is recommended on the premise that the present certificate supplies that innovation.
