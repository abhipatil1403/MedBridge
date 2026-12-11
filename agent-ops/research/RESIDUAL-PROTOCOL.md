# Residual Approval Planner: experiment protocol

Protocol version: residual-experiment/1. Written before the first benchmark run.

Amendment: residual-experiment/2. The exploratory v1 summary is retained as
`results/residual/exploratory-summary.json`; some initial timings overlapped
verification commands and are not the final performance evidence. Before the
final run, add explicit scaling stress cases and give the monolithic cache the
same irrelevant-fact/expiry projection as the component cache. These are declared
post-exploratory robustness checks, not retrospectively preregistered hypotheses.
Final timings run without concurrent verification commands.

## Question and falsifiable hypotheses

Does component-local incremental repair reduce end-to-end planning time after
updates, while matching full robust optimization on progress, review cost and
effort? Primary comparator: actual incremental Z3 Optimize, not full rebuild.
Secondary comparators: fresh Z3 Optimize, HiGHS MILP, monolithic exact enumeration
and monolithic cached CEGIS. A fixed-action adapter is a restricted-policy
ablation, not an official reproduction of ACG, Matoi or any published system.

H1: all exact strategies agree on the objective triple. A disagreement is a
correctness failure, not a claimed advantage. H2: component repair has lower
paired template-median update latency than incremental Z3. This may be false.
H3: branch optimization can reduce modeled review cost versus a fixed branch.
H3 does not establish novelty over a baseline that also optimizes branches.

## Inputs and splits

Eighteen structurally distinct graph templates vary alternative width (2–4),
preparation chain length (1–3), and independent versus AND-joined record work.
Three administrative domain labels do not create extra independent datasets.
Templates with `template % 3 === 2` are held out (six); twelve are development.
Splits are fixed in code and checked by structural fingerprints. No tuning on
held-out timings or silently removing unfavorable scenarios is permitted.

Each template is tested with 14 named updates: unchanged, unrelated fact,
material fact, recipient, authority epoch, inactive authority, expiry, unknown
attempt, confirmed prefix, positive no-effect, changed current payload after an
unknown attempt, new cross-component budget, reduced budget, missing evidence.
Seeds vary quantities/costs only; they are not independent workflow templates.

All methods receive exactly the same snapshots, grant assertions, resource
limits, uncertainty and review options. Updates are single changes to a common
base. Longitudinal dispatch/recovery tests are separate from this performance
benchmark. There is no LLM judge, patient data, remote sending or paid service.

## Measurement

Record initial priming separately from updates. Interleave strategy order by a
deterministic rotation. Report median and p95 wall time, weighted guaranteed
progress, modeled review cost, effort, HOLDs, oracle safety failures and objective
disagreements. Python worker startup is measured separately; persistent workers
avoid charging interpreter startup per snapshot. Report both worker time and
transport-inclusive time. Compare paired medians per graph template, with a
separate held-out summary. No independence claim for seeds/updates/repeats.

Independent JavaScript oracle checks every emitted plan over all unknown worlds.
Small cases additionally use exhaustive action/review enumeration, cross-checked
against HiGHS and Z3 by `npm run test:residual-solvers`. The oracle is independently
implemented but not an external audit. All baselines are finite-model exact
implementations/adapters; these runs are not published-system reproductions.

Default full run: 3 seeds × 3 repeats × 18 templates × (1 prime + 14 updates)
× 7 strategies. Record actual arguments, source hashes, platform and dependency
versions. Timing thresholds are not CI pass/fail conditions. Any correctness
failure makes the experiment command fail after saving its diagnostics.

Additional stress suite: 8/12/16/24/32/48 actions, either independent groups of
four or one shared budget, component repair versus incremental Z3, with both
priming and a material local update recorded. Larger coupled components may
legitimately return HOLD at the enumerator's bound. Report those outcomes and
regressions; never count HOLD as successful completion or a speed improvement.

## Claim boundaries

The model is a finite DAG with nonnegative integer resource usage, independent
binary unknown outcomes, monotone prerequisites and goals, static review costs,
explicit scopes and authenticated input assumed by the caller. No cycles,
observation-contingent policy synthesis, refunds as negative actions, arbitrary
predicates, real human response models or external exactly-once guarantees.

Within this model, worst-case uncertainty has an exact compact encoding: use
all possible past effects for resource/exclusivity limits, and only confirmed
past effects for prerequisites/guaranteed goals. The Z3 baseline exploits this
fact; weakening it to force enumeration would be unfair. HiGHS and the oracle
enumerate worlds independently.

Safety tests and exact agreement are finite evidence, not a formal proof over
arbitrary deployments. Faster caching, if observed, is not automatically a novel
algorithm: component decomposition, weighted set cover, CEGIS and incremental
SMT are established techniques. If incremental Z3 matches or beats the proposed
method, explicitly report H2 unsupported. No numerical claim about human time,
clinical benefit, production latency or acceptance by a journal follows.
