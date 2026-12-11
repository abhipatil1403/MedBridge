# Implicit policy updates: concrete construction, proofs and novelty boundary

Date: 11 December 2026. Theoretical construction only; no application code or benchmark implementation. Proofs are mathematical arguments under the model below, not machine-checked proofs. No performance results or first-in-the-literature claims are made.

## 1. Main finding

A concrete compiler can handle evidence-context revisions without rebuilding every materialized policy state: retain each history's support before conditioning on the current context, index those supports, and repair only states whose conditioned support changes. An existing exact minimax search can then repair their values.

This is more precise than the previous unspecified edit compiler. It also reveals a limitation of that research direction: support/provenance maintenance, context-aware caching and lazy minimax repair each have close prior art. **This construction is not presently established as a genuinely new algorithm.** Do not code it or present it as our invention merely because it is now specified.

The strongest established mathematical points here are the exact revision-stable key, a counterexample to current-belief-only cache transport, a from-scratch equivalence argument, an unaffected-value reuse theorem, and a cost bound that exposes index/preprocessing overhead. Their global publication novelty is not established.

## 2. Correction to the comparison with Minimax LPA*

[Likhachev and Koenig, Speeding up the Parti-Game Algorithm, NeurIPS 2002](https://proceedings.neurips.cc/paper_files/paper/2002/file/d827f12e35eae370ba9c65b7f6026695-Paper.pdf) already introduces Minimax LPA*. Section 3.3 explicitly explains that states can be initialized when encountered rather than all up front. The [ICAPS 2005 generalized framework](https://cdn.aaai.org/ICAPS/2005/ICAPS05-011.pdf) develops it further.

Therefore the claim "ours is implicit/lazy, whereas Minimax LPA* requires an eagerly built complete graph" is false. A fair baseline must give Minimax LPA* a lazy successor generator. The remaining comparison concerns how semantic edits are translated into correct changed-state notifications, not whether lazy search was invented here.

## 3. Restricted mathematical model

Let W be a finite, explicitly defined universe of possible worlds. An authoritative current evidence context is a nonempty set C contained in W. A revision can remove worlds or restore worlds previously excluded by revisable assumptions. It cannot contradict immutable execution receipts by simply deleting those receipts.

Choose an envelope Omega contained in W such that every context admitted in this compiler epoch is contained in Omega. If a later revision leaves Omega, the compiler must rebuild/refine its provenance from a complete trace record, or fall back to fresh compilation. It cannot silently use the old key outside its guarantee.

There is a finite set E of one-shot interactions. Each e has a fixed finite observation map o_e:W->O_e. Observation labels include complete approval/denial and grant-scope results. Define the outcome support:

    Q_(e,o) = {w in W : o_e(w)=o}.

Interactions reveal fixed world properties or acquire a scoped approval. They do not newly execute physical workflow effects before a terminal continuation is selected. A separate observable state kappa records used interactions, acquired exact grants, consumed grants/durable history, and any protocol order needed for Markov sufficiency. Its update u(kappa,e,o) is fixed during the compiler epoch. An observation is never silently rebound to a different historical authority version.

Legal actions, terminal completion and interaction costs are functions of (B,kappa,theta), where B is the compatible-world set and theta the fixed semantic contract. They may involve all shared resources and all workflow branches; independence is not assumed. A terminal completion is safe in every world in B. An empty B is an inactive/unreachable state, not a successful completion.

For the main update theorem only C changes. W, Omega, observation maps, kappa transitions, theta and the available interaction templates stay fixed. Changed recipients, new action templates, different observation semantics or historical grant bindings are not covered by the fast-update theorem; rebuild or use a separately proved semantic compiler. This restriction means the construction does not solve every possible MedBridge contract edit.

The target is minimum worst-case remaining interaction cost. Each transition consumes an unused interaction, so the policy problem is finite and acyclic in the number of unused interactions.

## 4. Why transporting a current-belief cache can lose information

An initially tempting set example uses W={a,b,c}, current context C={a}, and unconditioned supports:

    S_1={a,b}, S_2={a,c}.

These both condition to {a}; after C'={a,b}, they would condition to {a,b} and {a}. However, this is only a set pattern, not yet a realizable pair of cache-equivalent histories in the stated model.

**The proposed active-state counterexample fails under the restricted model.** With deterministic fixed observations and equal used-interaction sets, two different outcome assignments either have disjoint supports or identical assignments. Identical assignments have identical supports; disjoint supports cannot both contain a. Thus the above pattern cannot justify merging and later splitting two active states with equal kappa. Reordering the same fixed tests does not rescue the example.

A valid DORMANT example is narrower. Let one verification e return a, b or c in the corresponding world. Its b and c outcome histories have supports {b} and {c}, equal used-interaction set {e}, and otherwise equal kappa when the result has no separate protocol effect. Both currently have empty conditioned beliefs. Under C'={a,b}, the b branch activates while c remains empty. An updater cannot treat all discarded empty branches as permanently interchangeable unless it can regenerate their distinct outcome supports. Fresh successor generation is a correct alternative to storing that provenance.

The concrete compiler benefit to investigate is therefore reactivating dormant branches and updating their contexts, not a newly discovered necessity to split arbitrary active belief nodes. This materially weakens the claimed novelty gap. A richer observation model might admit active splitting, but would require a different example and a new sufficiency proof.

**Lemma 0 (active support reconstruction).** Let B be a nonempty belief produced by a history whose used-interaction set R is known. Pick any w in B. For every e in R, the actual recorded outcome must equal o_e(w), since w is consistent with the entire history. Therefore:

    S(history) = intersection over e in R of Q_(e,o_e(w)).

The result does not depend on the representative w. Thus B plus R and the fixed observation maps already determine the unconditioned support of every active history in this model. Storing T is a materialization/indexing choice, not extra active-history information that an ordinary correct cache fundamentally lacks. When B is empty there is no representative, so a dormant descriptor must retain the branch outcome or be regenerated from its parent. This further narrows the prospective contribution.

## 5. Concrete support-indexed compiler

For history h, retain the context-independent support:

    S(h) = intersection of Q_(e,o) for observations in h.

Use T(h)=S(h) intersection Omega as the support component of a stable compiler key (T,kappa). The active belief is B_C(T)=T intersection C.

For every materialized key, keep:

- its stable T and sufficient kappa;
- the current B, terminal-test result and action-legality results;
- exact values or explicitly bounded/unresolved search records, never labeling an unresolved node exact;
- for each expanded legal interaction, an outcome descriptor for EVERY outcome whose T intersection Q_(e,o) is nonempty, including descriptors with empty current B;
- references to all semantic predicates used to certify its legality, terminal status and Bellman result;
- an inverted index I(w) of materialized support records containing w.

Dormant descriptors retain their T and kappa update, but do not recursively materialize their unreachable descendants. A newly activated descriptor expands through the same fresh successor generator as any first visit.

An action with a false legality result is not forgotten. If its state's B changes, its legality is reevaluated along with the other action templates. An unexpanded action may be excluded from an exact root proof only by a valid lower-bound argument or an exact terminal result; ignoring an ungenerated alternative is not an optimality certificate.

### Update procedure (mathematical pseudocode, not implementation)

    INPUT: old C, revised C', support-indexed records, exact-search artifact
    require C' is nonempty and C' subset Omega
    require fixed epoch model assumptions above still hold
    Delta := symmetric difference(C,C')
    Dirty := union of I(w) for w in Delta
    update each affected record's B by the relevant membership flips
    for each dirty materialized state, including previous terminal states:
        revoke cached exactness and bounds unless separately revalidated
        use zero as a safe nonnegative-cost lower bound if no proof survives
        keep an upper bound only from a revalidated complete policy witness
        reevaluate terminal and all action-legality predicates as needed
        mark every unchecked predicate stale; never exclude an action using it
        reconcile previously expanded outcome descriptors, including dormant ones
        enqueue changed equations/unresolved successors for exact repair
    lazily create newly reached states using (T intersect Q_(e,o), u(kappa,e,o))
    run an existing sound exact minimax repair procedure with valid bounds
    accept a policy only after complete root optimality/safety certification

Outside the fixed-model assumptions, reject the fast path and compile fresh. Repeated model revisions during the update require snapshot/version validation and restart/retry; no concurrent-update theorem is claimed.

## 6. Proof: stable support key

**Lemma 1.** If two histories have equal kappa and equal T, they induce identical beliefs and legal continuation problems for every context C contained in Omega.

Proof: both beliefs are T intersection C. Legality, terminal feasibility and costs depend only on that belief, kappa and the fixed theta. Their outcome transitions have supports T intersection Q_(e,o) and identical updated kappa. Induction on remaining interactions gives identical continuation behavior and minimax value. QED.

**Theorem 1 (coarsest exact-belief support key).** For supports S_1,S_2, the following are equivalent:

    S_1 intersection Omega = S_2 intersection Omega
    for every C subset Omega: S_1 intersection C = S_2 intersection C.

Proof: the first equality remains true after intersection with any such C. Conversely, if a world w lies in the symmetric difference within Omega, choose C={w}; the intersections differ. QED.

This is minimality for preserving EXACT BELIEF SETS under all subcontexts, with kappa fixed. It is not a proof of a smallest policy automaton: different beliefs can sometimes have the same control value/behavior. It is also an elementary set-theoretic result, not established algorithmic novelty.

**Corollary (restriction-only case).** If C' is always contained in the original C, equality of original conditioned beliefs suffices to transport the belief equality to C'. Expansion outside that original context is the case requiring dormant provenance or fresh reconstruction. This explains why ordinary evidence acquisition may not need the stronger key.

## 7. Proof: update exposure and unaffected values

**Theorem 2 (exact support exposure).** For a stored record with support T:

    (T intersection C) differs from (T intersection C')
       iff T intersection Delta is nonempty.

Proof: their symmetric difference is exactly T intersection (C symmetric-difference C'). Thus the inverted index returns every changed belief and no unchanged-belief record. QED.

This is an exact statement about support records, not a claim that every dirty record's OPTIMAL VALUE changes. Some belief changes leave the optimum unchanged.

**Theorem 3 (unaffected exact-value reuse).** If T intersection Delta is empty, a previously exact value at (T,kappa) remains exact, under fixed epoch semantics.

Proof: the active belief at that state is unchanged. Every descendant's support is a subset of T, so its intersection with Delta is also empty. The complete descendant legal policy problem, including potential unexpanded alternatives, is therefore unchanged. The old exact value and policy witness remain valid. This uses the model assumption that semantics depend on B,kappa,theta, not separately on the global C. QED.

In particular a dirty descendant cannot have a clean ancestor connected by these support-subset transitions. Indexed exposure includes its materialized ancestors automatically. A sound index can still conservatively return extra nodes; that affects efficiency, not correctness.

## 8. Proof: equivalence to fresh compilation

**Theorem 4.** After a context revision, the support compiler with lazy expansion presents the same reachable legal policy problem as a fresh compiler at C', up to duplicate states with identical behavior.

Proof by induction on history length. At the root, both have belief C' and identical sufficient kappa. Assume the correspondence at a reached state. Both evaluate the same legality predicates over B,kappa,theta. For every legal interaction e and outcome o, the successor compatible-world set in both is B intersection Q_(e,o), with the same kappa update and cost. The support compiler includes every nonempty such successor: old active descriptors are reconciled, old dormant descriptors activate when needed, and previously unexpanded states use fresh generation. Empty branches are not actual outcomes. Terminal predicates agree. This proves the reachable correspondence at the next depth. Finite induction covers the whole policy problem. QED.

To avoid a hidden gap, this theorem requires a complete successor generator for all finite action templates, not just edges selected in the old optimal policy. Omitting disabled alternatives or old empty outcomes invalidates the induction.

**Theorem 5 (optimality after repair).** A sound exact minimax backend on that repaired model yields the same root value as a sound exact fresh solve, including infeasibility.

Proof: Theorem 4 preserves legal policies, observations and costs. Unaffected reused exact values are valid by Theorem 3. Recompute other required values with the finite Bellman recurrence, treating unresolved branches as unresolved rather than zero. Backward induction yields the fresh root value. QED.

This theorem assumes correct exact repair. It does not prove a new implementation of Minimax LPA* or certify arbitrary stale lower bounds. If the backend cannot accept topology/legality changes directly, use a proved adapter or clear its affected records; do not assume an edge-cost update interface automatically covers every edit.

## 9. Complexity with the actual costs included

Let N be the number of stored support records, K the total number of stored world-to-record incidences, and:

    exposure(Delta) = sum over w in Delta of |I(w)|.

With explicit bitsets and an inverted index, changed-record discovery and membership flips cost O(|Delta|+exposure(Delta)), including deduplication via an epoch mark. Total update work additionally includes all reevaluated predicates/outcome descriptors, new state/index construction, exact-search repair and certificate checking. No bound on those terms is silently assumed.

Index memory is O(K), potentially O(N*|Omega|), in addition to policy/search data. Building each support and its index costs time. With symbolic/BDD supports, these incidence bounds no longer apply automatically; charge Boolean operations and satisfiability/indexing separately. W itself may be exponential in the original unresolved-event count, which must be reported.

Across arbitrary context revisions, one incidence can be revisited arbitrarily often. There is no claimed O(K) total amortized bound unless an additional monotone-update restriction is imposed. A single revision can dirty the whole model. Initial solve, memory inflation from the stable key and rebuilds outside Omega belong in the experiment.

## 10. Prior-work comparison and actual novelty assessment

| Prior work | What overlaps | What must not be claimed |
|---|---|---|
| [Minimax LPA*, 2002](https://proceedings.neurips.cc/paper_files/paper/2002/file/d827f12e35eae370ba9c65b7f6026695-Paper.pdf), generalized 2005 | Lazy state initialization and reuse of minimax search after graph changes. | The compiler is not the first lazy or incremental minimax algorithm. |
| [de Kleer, ATMS perspective, 1993](https://www.dekleer.org/Publications/A%20Perspective%20on%20Assumption-based%20truth%20maintenance.pdf); [Extending the ATMS, 1986](https://dekleer.org/Publications/AIJ%20Version%20Light%20Copy.pdf) | Preserve support across contexts, attach multiple environments to shared conclusions, and reuse information under assumptions. | Retaining context-independent support/provenance is not new in general. |
| [Dechter, Lelis and Otten, context-minimal caching, 2015](https://ics.uci.edu/~dechter/publications/r218a.pdf) | Contexts define when cached subproblems are equivalent and mergeable. | A sufficient cache signature is not by itself a new principle. Their graphical-model separator context differs from the evidence context C here; terminology is not a novelty proof. |
| [Brognoli, Lamperti and Scandale, Incremental Determinization of Expanding Automata, 2016](https://doi.org/10.1093/comjnl/bxw044) | Reuse subset-construction results as the underlying automaton expands. | Incremental observer/powerset construction is established. Only the accessible abstract was inspected here; it is insufficient to exclude a closer full-text construction. |
| [Acar, Self-Adjusting Computation, 2005](https://www.cs.cmu.edu/~rwh/students/acar.pdf) | Dependency-indexed selective recomputation. | An inverted support index and dirty-state propagation are established mechanisms. |
| [Adam and Eiter, Incremental Lazy Grounding, 2025 work in progress](https://taasp.at/2025/assets/paper/3_Incremental_Lazy_Grounding_W.pdf) | Lazy compilation and reuse across multiple solving rounds. | Changing only materialized semantics is not an unexplored idea. This is work in progress, not a claim of an established planning theorem. |

**Decision:** the restricted construction is concrete and has the proofs above, but its components can be understood as context-support maintenance plus an existing incremental minimax backend. A workflow-specific synthesis of these components is not enough to establish the supervisor's requested original algorithm. I have not found evidence that the exact construction and theorem package is published verbatim, but absence of a matching paper is not a positive novelty result.

The active-state merge qualification and reconstruction lemma in Section 4 are particularly important: they remove an apparently promising information-loss distinction once one-shot interaction identity is retained. Do not use the unqualified example to manufacture a gap. A support-indexed front end may still offer a performance trade-off, but that requires experiments and does not establish a new algorithmic principle.

## 11. Strong comparisons if the construction is studied further

Compare the SAME exact minimax backend behind these front ends:

1. Fresh lazy belief compilation for every revision.
2. Current-belief caching with safe full rebuild on context expansion.
3. A generic provenance/ATMS-style context-support front end.
4. Generic dependency-maintained support intersections.
5. The envelope-indexed compiler above.

Give Minimax LPA* a lazy successor generator in every applicable configuration. Also use a separate tiny exhaustive policy oracle and a matched scenario-tree MILP for objective agreement. Existing static residual planners are not exact adaptive-policy competitors.

Measure first-solve and per-update total time, solve coverage, peak memory, K, exposed records, new dormant activations, repeated predicate evaluations, exact-search work and full independent certificate-checking time. Compare updates that only restrict C, relax it, alternate in/out, affect nearly every support, or leave supports/value unchanged. All error and timeout counts remain visible.

Use complete revision streams and hold out entire observation/context families. A local-data update test is not evidence for recipient edits, changed observation kernels or arbitrary graph schemas. The public pipeline metrics in [the existing protocol](PIPELINE-COMPARISON-PROTOCOL.md) remain separate from this compiler study.

## 12. What can honestly be stated now

> We specified a support-indexed compiler for a restricted implicit recovery-policy update problem and derived revision-stability, update exposure, fresh-compilation equivalence and optimality-reuse arguments. We also found that Minimax LPA* is already lazy, that context support has strong truth-maintenance prior art, and that the proposed active-state splitting example fails under an important one-shot-model assumption. We therefore have a concrete theoretical construction, but have not established a genuinely new algorithmic contribution.

No implementation should be justified as a new invention on the basis of this document. A positive novelty claim still requires a construction or theorem beyond the established support-maintenance/minimax combination, with the stricter model distinctions above respected.
