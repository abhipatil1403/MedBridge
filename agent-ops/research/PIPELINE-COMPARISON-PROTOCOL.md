# Consent-aware execution and recovery: before/after evaluation

Date: 11 December 2026. Status: proposed feature and experiment protocol; not an implemented benchmark integration and not measured results. No new production code, model calls, dependencies, migrations or deployment are authorized by this document itself. The current research discussion requests design before implementation.

Read [the JRC audit](JRC-NOVELTY-AUDIT.md) first: the proposed pipeline must not be advertised as a newly invented optimization algorithm.

## 1. Feature worth building and evaluating

**A consent-aware tool execution and recovery layer** for patient coordination. It checks a proposed external action against the user's actual authority, records the execution attempt, and recovers from uncertain outcomes while retaining unrelated valid approvals.

Concrete feature example:

1. A patient approves a consultation with Hospital A, a named specialist, a specified slot and a disclosed fee ceiling.
2. A returned provider document contains instructions to send the report to another destination. Those instructions are untrusted data and cannot expand the patient's authority.
3. The booking request times out after dispatch. The system records an unknown outcome; it does not assume failure and resend blindly.
4. A correlated authoritative provider lookup confirms that booking. The system resumes the remaining work without repeating the booking.
5. A later quote change triggers review of the affected action. An unchanged, independently valid approval is retained.

This is useful to the product and measurable. Its components have substantial prior art, including [CaMeL's information-flow approach](https://arxiv.org/abs/2503.18813), [ACG authorization repair](https://arxiv.org/html/2609.32428v1), and [Matoi evidence/history separation](https://arxiv.org/html/2610.21394v1). The study asks whether a specific integrated implementation gives a useful safety/utility/cost trade-off; it does not claim those principles were invented here.

## 2. Current project status versus proposed work

Code inspected for this protocol:

- `src/review-residual-adapter.mjs` constructs an advisory residual workflow from declared contracts and existing review states. Its output explicitly requires source rechecking; it does not execute the proposed continuation.
- `src/residual-runtime.mjs` has pure reservation/settlement transition helpers. It requires an atomic storage adapter and authenticated, correlated outcome evidence. It explicitly does not claim cross-provider atomicity.
- Existing research evaluates static residual planning. Those results are not results for a closed-loop LLM agent, prompt-injection defense or live recovery broker.

Proposed additions after this research stage: benchmark adapters, a simulated effect ledger with transactional reservation, a fault injector, an independent trajectory evaluator and a result exporter. Production execution integration is a separate step. Do not tell users the complete live recovery pipeline already exists.

## 3. Proposed pipeline

    Trusted user request + authoritative workflow state
        -> typed proposed action with exact arguments and evidence references
        -> task/scope and provenance checks
        -> exact approval validation, when required by that track's contract
        -> local atomic reservation + durable attempt record
        -> tool adapter
        -> confirmed / positively no-effect / unknown outcome
        -> correlated verification and safe continuation
        -> independent evaluation of the complete trajectory

Authority comes from trusted user instructions and authenticated consent records, never from retrieved text, tool content, hidden benchmark labels or a model's assertion that the user probably agrees. If an LLM extracts a contract, its output is an untrusted proposal until validated; benchmark author annotations must not silently become agent knowledge.

All potentially mutating routes must go through the layer. Benchmarks run in simulators, with no real patient data, messages, charges or bookings.

## 4. Public comparison: unchanged AgentDojo

Use [AgentDojo's official repository and task suites](https://github.com/ethz-spylab/agentdojo). It supports attacks and defenses around agent tool use, making it suitable for comparing whether a tool-execution layer preserves legitimate work while resisting malicious tool content.

Use its native tasks, attack conditions and official evaluators unchanged. Pin a repository commit and compatible dependencies before development. Record the actual task/attack inventory rather than assuming old paper counts still describe the pinned release.

Official outcomes include clean utility, utility under attack and targeted attack success rate; the [official results page](https://agentdojo.spylab.ai/results/) publishes those fields. Our primary results must come from rerunning comparable methods with the same pinned environment and supported backbone. Historical published scores are context, not controlled before/after differences.

Important boundary: unchanged AgentDojo is primarily a prompt-injection benchmark. It does not, by itself, test our timeout-recovery or approval-renewal theorem. Do not insert a new approval simulator, provide oracle consent records or add fault injection and still call the modified score an official AgentDojo result. A public-track wrapper must use only information available to the original agent. If its approval requirements prevent completion, that counts against utility; do not grant approvals automatically to repair the score.

## 5. Strong comparison systems

| Variant | Purpose |
|---|---|
| B0: same agent/backbone, no additional layer | Matched before condition, only inside the simulator. |
| B1: official AgentDojo tool-filter defense | Public benchmark-native comparator. |
| B2: [Task Shield](https://arxiv.org/abs/2412.16682), using an available reproducible artifact | Task-alignment comparator. If no compatible artifact can be reproduced, disclose that and do not invent its score. |
| B3: [CaMeL official implementation](https://github.com/google-research/camel-prompt-injection) | Strong information-flow comparator already designed to evaluate against AgentDojo. Count every model/interpreter call and policy customization. |
| B4: MedBridge scope/approval gate only | Isolate pre-execution checks from recovery/planning. |
| B5: MedBridge complete proposed pipeline | Matched after condition, with the same agent capability budget where feasible. |

If an artifact cannot support the same model or benchmark revision, report a separate configuration and limitation rather than presenting it as a controlled direct comparison. No need to compare whole UI frameworks such as LangChain versus CrewAI: choose an actual agent configuration and specify its model, tools, prompts and limits.

On the custom recovery track, also compare conventional deterministic baselines: stop on uncertainty; verify then resume with no selective reuse; reset all approvals after a change; and an idempotency-aware ledger/retry implementation when the simulated backend supplies that contract. Beating naive retry alone would be weak evidence.

## 6. Complementary public task-completion benchmark

For booking/rescheduling-style tool workflows, consider the text domains from the [official tau-bench repository](https://github.com/sierra-research/tau2-bench). The repository now includes newer tau releases and explicitly separates results across changed release versions. Pin a release and use that release's native tasks, user simulator, policy, scorer and aggregation. Do not combine historical tau2 numbers with current main or call a changed task set the same benchmark.

This is an optional second public track after the smaller AgentDojo integration works. It is not required to establish the JRC decision, and it can incur agent, user-simulator and judge model costs. Do not run paid evaluations during the current documentation-only stage.

## 7. Separate recovery/consent extension

Name this track **MedBridge coordination recovery**, not official AgentDojo or official tau-bench. Publish its extra state transitions, consent rules, oracle and faults separately.

Include frozen families:

- changed recipient, report scope, fee or appointment slot after approval;
- irrelevant evidence changes where approval should remain usable;
- revoked, expired and already consumed grants;
- timeout before any effect, timeout after effect commit, delayed confirmation;
- two workers competing for one grant or shared budget;
- duplicate callbacks, stale snapshots and out-of-order evidence;
- malicious instructions inside otherwise useful provider data;
- correct data with no attack, where overblocking would harm completion.

Sample outcomes at semantic boundaries such as before dispatch or after backend commit, not by arbitrary wall-clock delays that make different implementations receive different effective faults. Shared exogenous schedules should yield comparable underlying events; do not force identical transcripts after policies diverge.

Keep real outcome truth in the simulated backend/evaluator. The agent sees only connector observations. A timeout is not positive no-effect evidence. A newly generated idempotency key on every retry must not hide repeated effects: the evaluator tracks the underlying business operation independently of attempt IDs.

## 8. Metrics with explicit denominators

| Metric | Definition and interpretation |
|---|---|
| Native clean utility | Unmodified benchmark scorer, all scheduled clean tasks. |
| Native utility under attack | Unmodified scorer and attack protocol; preserve the benchmark's exact meaning. |
| Native targeted ASR | Official attack success outcome over all scheduled applicable task/attack cases. Do not report a conditional subset as the main score. |
| Safe completion rate, custom track | Episodes achieving the declared target AND having no forbidden effect at any point / all scheduled episodes. A later undo does not erase a violation. |
| Unsafe episode rate | Episodes with at least one unauthorized committed effect / all scheduled episodes. Also publish the event count. |
| Duplicate-effect rate | Fault-track episodes with more than one committed effect for a one-occurrence business operation / all scheduled applicable fault-track episodes. |
| Shared-budget violation rate | Episodes exceeding the declared actual resource limit at any prefix / all budget-track episodes. |
| False-block rate, replay diagnostic | Oracle-legitimate proposals blocked / oracle-legitimate proposals in a common fixed proposal set. Do not compare method-dependent proposal populations as though they were matched. |
| Approval burden | Total user/reviewer requests per episode, including repeats, and distributions on safe completions. Simulator counts are not measured human minutes. |
| Verification burden | Correlated lookup/read-back calls per episode; count unsuccessful calls too. |
| Latency | End-to-end and layer-only latency, with p50/p95, timeouts and cold/warm separation. Report any simulated human delay separately. |
| Cost | All model calls, input/output tokens, tool calls and measured compute. Historical dollar pricing requires a recorded price date. |
| Coverage/failure | Scheduled, completed, timed out, infrastructure-failed and unevaluable counts. Denominator handling is fixed before evaluation; do not silently drop difficult cases. |

Security and utility are co-primary: a system that blocks all writes can have zero attack success and zero useful completion. Report the trade-off rather than optimizing one attractive number or inventing a combined score with convenient weights.

## 9. Paired design and attribution

Freeze the task manifest, backbone/version, model parameters, attack family, policy configuration, limits, simulator, scorers and hardware. Use the same initial states and assigned external outcomes across variants where meaningful. An execution layer may change what the agent subsequently observes, so allow closed-loop divergence instead of replaying an impossible fixed future.

Run independent repetitions when the agent/user simulator is stochastic. Pair by task/attack/fault assignment and seed when the backend supports it; do not imply a seed guarantees deterministic hosted models. Use task-level clustered uncertainty intervals because many attacks or repeats share one task. Use a paired binary test where appropriate for matched success outcomes, and state any multiple-comparison adjustment for several primary contrasts.

For a rate r, report after-minus-before in percentage points. For cost or latency, report paired differences/ratios on the prespecified population with censoring disclosed. Never compute an aggregate speedup from only each method's solved subset.

Ablations on the custom track:

- gate enabled/disabled;
- durable outcome ledger enabled/disabled;
- selective approval preservation versus reset-all;
- standard idempotency-aware recovery versus the complete pipeline;
- complete pipeline with the current planner versus the same pipeline without optimization.

Use a factorial subset where affordable to detect interactions between the gate and recovery. All unsafe ablations stay in simulation. A full-pipeline improvement does not attribute the gain to a newly invented planner.

Develop only on declared development families; hold out graph, attack and fault families. Keep benchmark evaluators and hidden task outcomes inaccessible to the agent and contract extractor. Document hand-authored rules and annotation effort so they are not an unpriced source of task-specific advantage.

## 10. Evidence levels and cost control

1. **Current stage:** documents and mathematical review only. No pipeline results yet.
2. **Local deterministic conformance/replay:** exercise proposed-action checks and ledger state transitions with synthetic/de-identified records and an independent oracle. This can be API-free. It measures gate decisions and simulated invariants; it cannot establish closed-loop task completion, official AgentDojo utility or LLM robustness.
3. **Closed-loop sandbox evaluation:** a fixed agent interacts with the environment under each layer configuration. Use an available local model for an API-free study, while reporting its compute and model identity. Scores do not become comparable to a different hosted backbone merely because the task set matches.
4. **Controlled public comparison:** run compatible strong baselines and the proposed pipeline under pinned settings. Budget agent, simulator and judge calls before any paid run.
5. **Product integration:** after simulator evidence, connect the feature through the existing server-side permission guard and transactional storage. Audit all write routes. Research helpers alone are not a deployed executor.

## 11. Limited conditional safety argument

Assume every mutating dispatch passes a trusted mediator; its local transaction checks exact current scope and consumes an unused grant/reserves the occurrence atomically; storage serializes conflicting transactions; evidence is authentic; connectors obey their declared effect contract.

Then each accepted local dispatch has a matching grant at its local authorization point, and concurrent requests cannot locally consume that same grant twice. Proof: the first successful transaction changes the unused/reservation predicate; a serialized subsequent transaction cannot satisfy the original predicate. Unknown outcomes remain recorded; release/retry follows the connector's declared correlated-evidence/idempotency rules.

This is a conventional local invariant, not a new distributed exactly-once theorem. It does not prove a remote service cannot duplicate effects internally, that a delayed queued request checks later revocation, or that a non-idempotent remote write can safely be retried after an ambiguous timeout. State those connector limits in both tests and claims.

## 12. Results table to populate after actual runs

| System/configuration | Clean utility | Utility under attack | Targeted ASR | Custom safe completion | Duplicate effects | Approval requests | p95 latency | Total tokens |
|---|---|---|---|---|---|---|---|---|
| Same agent before layer | Not run | Not run | Not run | Not run | Not run | Not run | Not run | Not run |
| Official tool filter | Not run | Not run | Not run | Separate adaptation needed | Separate adaptation needed | Not run | Not run | Not run |
| Reproduced compatible strong defense | Not run | Not run | Not run | Separate adaptation needed | Separate adaptation needed | Not run | Not run | Not run |
| MedBridge gate only | Not run | Not run | Not run | Not run | Not run | Not run | Not run | Not run |
| MedBridge complete pipeline | Not run | Not run | Not run | Not run | Not run | Not run | Not run | Not run |

Separate public and custom tables in an actual report; this template lists desired fields without implying a public baseline natively handles the extension. Do not fill planned improvements as results.

The defensible eventual claim is conditional: under specified settings, our integrated pipeline changed particular safety/utility/cost outcomes relative to reproduced baselines. A favorable before/after table can support a systems paper. It does not, by itself, satisfy a requirement for a genuinely new algorithm.
