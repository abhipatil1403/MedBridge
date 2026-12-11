# MedBridge product algorithms: source-grounded research screen

Date: 11 December 2026. Read-only source inspection and literature review, plus this research note. No application code, experiments, migrations or deployment. No original algorithm is certified by this document.

## 1. Decision

The strongest distinct PRODUCT research problem found is **like-for-like comparison of incomplete hospital quotes, coupled to selective clarification**. It is materially different from agent recovery and policy updates and is grounded in existing MedBridge code.

However, the closest prior work already covers robust selection with information discovery, minimax-regret elicitation and set selection under explorable uncertainty. Therefore "compare uncertain quotes and ask useful questions" is NOT a defensible original algorithm. This screen has not established a new algorithm meeting the supervisor's requirement. Do not implement another named method on that premise.

The potential remaining research task is to derive a genuinely different efficient algorithm for structured bundle/inclusion uncertainty and provider-grouped clarification costs. Its novelty and a nontrivial theorem remain unresolved. Differences in application vocabulary, a new score or a generic MILP are insufficient.

## 2. Source evidence

| Existing source | Observed implementation | Research relevance |
|---|---|---|
| `src/app/compare/compare-client.tsx`, around line 86 | Determines the lowest catalogue estimate using `min_cost_usd` after selecting a treatment name. | Catalogue minimums alone do not establish matched package scope or final patient-specific total cost. This is not the same function as the patient quote audit. |
| `src/app/api/ai/audit-quotes/route.ts`, around lines 151-199 | Has an LLM audit and a deterministic fallback. The fallback uses exclusion-keyword warnings, a fixed monetary warning range, a heuristic transparency score and an unconditional `Within Benchmark` label. Its brief also asserts standard fee coverage. | This fallback is not a validated cost/comparability algorithm. Those generated values/claims must not serve as ground-truth research labels. No behavior was changed during this review. |
| `src/lib/cost-benchmarks.ts` | Stores illustrative procedure/destination ranges and inclusion text. | These are planning inputs, not a corpus of adjudicated individual quotes or outcome labels. |
| `src/lib/inquiry-match.ts` | Exact email/phone matches receive fixed scores; a name-only match is insufficient to merge, and returned explanations call for identity/episode review. | Patient-versus-household-versus-care-episode linkage is a separate candidate. Existing healthcare linkage work is substantial; adding an abstention threshold would not establish novelty. |

Source inspection establishes current behavior, not clinical or financial validity of catalogue data.

## 3. Closest prior work checked BEFORE recommending the topic

| Primary/technical source | Relevant established contribution | Consequence |
|---|---|---|
| [Chen, Goerigk and Poss, The robust selection problem with information discovery](https://arxiv.org/html/2501.02510v1), January 2025 preprint | Query uncertain parameters before choosing; studies objective and constraint uncertainty, NP-hard general cases, polynomial special cases and LP/MILP formulations. | A quote-selection query model must be compared mathematically with this, not merely with cheapest-price sorting. Its particular budgeted-uncertainty models are narrower than every possible bundle model, but that does not prove a new bundle algorithm exists. |
| [Adam and Destercke, Possibilistic Preference Elicitation by Minimax Regret, 2021](https://proceedings.mlr.press/v161/adam21a/adam21a.pdf) | Regret-based elicitation under uncertainty in decision support. | Minimax regret and asking questions until a recommendation is reliable are established ideas. |
| [Set Selection under Explorable Stochastic Uncertainty via Covering Techniques](https://media-api.suub.uni-bremen.de/api/core/bitstreams/5c25bb62-e775-4d3c-b2eb-1ac0d49aee7a/content), Chapter 6 | Identifying a minimum-weight set when uncertain element weights can be queried; covering-based algorithms and hardness. This link is the author's dissertation treatment, not a separate new algorithm proposed here. | Bundled costs/shared line items can lead directly into an existing set-selection problem; that reduction must be checked before claiming novelty. |
| [Round-Competitive Algorithms for Uncertainty Problems with Parallel Queries](https://link.springer.com/article/10.1007/s00453-022-01035-6) | Adaptive/parallel querying and witness-based query guarantees under explorable uncertainty. | Batching clarifications and using witness sets are not new by themselves. |
| [Hyafil and Boutilier, Regret-based Incremental Partial Revelation Mechanisms, AAAI 2006](https://www.cs.toronto.edu/~cebly/Papers/_download_/HyafilBoutilier_aaai06.pdf) | Partial information revelation and minimax-regret mechanism design, including incentive questions. | Provider-controlled missing information and strategic disclosure are not an untouched general research area. |

Other product candidates screened:

- Entity/episode resolution: [Nanayakkara and Christen, temporal/spatial record linkage, 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9707848/) and [temporal graph-based clustering, 2018](https://arxiv.org/abs/1807.02262) already incorporate constraints into linkage. The existing phone/email heuristic can be improved, but that is not automatically a new matching algorithm.
- Medical-result normalization: [LabRS](https://pmc.ncbi.nlm.nih.gov/articles/PMC6251547/) already standardizes diverse laboratory records, including textual/numerical normalization. No originality claim should be based on unit/date conversion alone.
- Chronological document reconciliation: temporal clinical reconciliation has substantial prior work, including [medication-list temporal reasoning](https://digital.ahrq.gov/sites/default/files/docs/publication/r03hs018288-zhou-final-report-2011.pdf). A medical timeline plus an LLM is insufficient novelty.

This is a targeted screen, not an exhaustive review or proof that no original algorithm can be developed in these areas.

## 4. Exact quote problem worth formalizing

Let h index hospitals, d a clinician/patient-approved fixed service requirement, and z the unresolved quote terms. Terms can include stay caps, implant coverage, included services, conditional charges and exclusions. A quote-completion model defines C_h(d,z), the total for the SAME declared requirements. Let Z contain all completions supported by authoritative quote text and any explicitly justified bounds.

Do not infer that unknown exclusions cost zero, invent a range, assume equal unit prices across hospitals, or assume that a cheap provider is clinically appropriate. Clinical eligibility is a separate input. Currency/date conversions need declared assumptions, not silent historical-rate comparisons.

A clarification question has a declared cost and returns a supported constraint on Z. Questions can be grouped by provider/contact session; the resulting costs may be nonadditive. An answer changes uncertainty, not the actual user's required treatment or consent.

Desired output: a provably comparable cost recommendation with a stated tolerance, or an explicit unresolved set and the next clarification. A total order is not mandatory when evidence cannot justify one.

## 5. Known baseline correctness results, not original theorems

Define the pairwise worst-case excess:

    D(h,j)=sup over z in Z of [C_h(d,z)-C_j(d,z)].

If D(h,j)<=0 for every eligible j, then h is no more expensive than any eligible quote in every supported completion. Proof: each actual supported z satisfies every supremum bound. This is standard robust dominance.

More generally:

    Regret(h)=sup over z in Z of [C_h(d,z)-min_j C_j(d,z)]
             =max_j D(h,j).

The equality holds for a finite provider set because the inner expression is max_j[C_h-C_j], and supremum commutes with that finite maximum. Therefore Regret(h)<=epsilon certifies at most epsilon cost disadvantage against the cheapest eligible alternative under the declared completion model.

If a supported answer shrinks Z to Z', each FIXED h's worst-case regret cannot increase. This does not prove that a particular elicitation strategy is query-optimal, competitive, or manipulation-resistant. None of these baseline results establishes a new algorithm.

Example, purely illustrative: A quotes 5,000 with one required additional day priced only within [1,000,1,500]; B quotes 6,200 including that same day. Completed totals are [6,000,6,500] versus 6,200. The lowest headline price does not certify the cheapest matched total. Whether one extra day is required is a declared scenario assumption, not a medical prediction.

## 6. What an original contribution would still have to supply

The open target is an efficient clarification/selection algorithm exploiting a precisely defined class of conditional bundle structures and provider-grouped query costs, beyond known robust-selection, MinSet and batch-query methods.

Before naming a method, require:

1. An explicit model and reduction audit: determine when it is exactly an existing problem, and do not treat hospital terminology as a distinction.
2. A concrete algorithmic operation absent from the closest algorithms, not just a new objective, score or generic solver call.
3. A nontrivial guarantee: for example an exact algorithm for a genuinely distinct structural class, or a proved query/approximation bound stronger than known results on that class. Merely re-proving robust dominance is insufficient.
4. Proofs of quote-scope correctness, sound stopping and honest treatment of unknowns; a separate complexity/query-cost proof; and counterexamples showing why needed assumptions cannot be removed.
5. Analysis that charges bundle normalization, ambiguity resolution, oracle calls, setup costs and preprocessing. An NP-hard subroutine cannot be hidden inside a supposedly cheap query score.

These are outstanding requirements. There is no concrete verified original algorithm to implement yet.

## 7. Strong before/after comparisons

Required methods on identical parsed quote inputs:

- current catalogue-minimum behavior and the patient-quote audit, reported as distinct existing product references;
- complete matched-scope robust upper-cost comparison;
- minimax-regret comparison with exact LP/MILP/scenario enumeration as appropriate;
- applicable robust-selection-with-information-discovery and explorable-uncertainty methods;
- budget-matched uncertainty-width and regret-reduction query heuristics;
- independent exhaustive adaptive-question oracle on small finite instances;
- any future proposed algorithm with its claimed new component disabled, using the same extraction, model and solver.

Separate input extraction from algorithm evaluation. The algorithm-only track uses the SAME adjudicated structured inputs for every method. The end-to-end track adds raw PDFs/OCR and reports extraction errors separately; do not improve extraction only in the proposed condition and attribute that gain to selection.

Metrics: unsupported cheapest-quote claims, matched-scope errors, false robust-dominance certificates, realized excess cost on declared completions, worst-case regret, clarification count/cost/contact sessions, unresolved/abstention rate, exact-oracle agreement, total latency and memory. Include parsed source provenance and all missingness/bundle assumptions.

Hold out entire hospitals/document templates and bundle structures where suitable. Public brochures and synthetic perturbations are not ground-truth patient final bills. Synthetic scenarios support formal correctness tests, not claims of real savings or clinical improvement. Real comparison-time savings require an independent human study with suitable data and authorization.

## 8. Bottom line for the research decision

We found a real product weakness and a distinct research problem, but not a cleared original algorithm. A defensible statement to the supervisor is that the current comparison logic motivates a structured quote-comparability problem; the obvious uncertainty/query solutions already have strong precedents, and a novel algorithmic result remains to be developed. No new code should be justified by claiming otherwise.
