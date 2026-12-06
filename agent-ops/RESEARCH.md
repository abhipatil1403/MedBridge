# Production agent and dashboard research

Reviewed 6 December 2026. These are observed platform patterns, not claims that MedBridge has adopted the vendors' infrastructure or achieved their scale.

| Reference | Useful pattern | MedBridge implementation |
|---|---|---|
| [n8n queue mode](https://docs.n8n.io/hosting/scaling/queue-mode/) | A control surface schedules jobs, separate workers execute them | Independent Docker dashboard + worker; jobs and timers persist in PostgreSQL rather than a Vercel request |
| [Temporal durable execution](https://docs.temporal.io/durable-execution) | Persisted progress, explicit failures and recoverable execution | Job checkpoints, lease fencing, bounded exponential retries and manual recovery |
| [LangGraph/LangSmith production runtime](https://www.langchain.com/blog/runtime-behind-production-deep-agents) | Memory, approvals, observability and durable state matter beyond prompts | Visible persisted run steps; actionable review queue and deterministic action receipts |
| [CrewAI tracing](https://docs.crewai.com/en/observability/tracing) | Inspect agent execution, model usage and outcomes | Per-run timeline, step duration, model usage metadata, budgets, last error codes and worker heartbeats |
| [Razorpay webhook reliability](https://razorpay.com/blog/payment-gateway-webhooks-india) | Duplicate and out-of-order events are normal; reconcile authoritative records | Read-only gateway comparisons. The existing portal remains the payment authority; no parallel charge/refund flow |
| [Docker image publication](https://docs.docker.com/build/ci/github-actions/push-multi-registries/), [GitHub Container Registry](https://docs.github.com/en/packages/working-with-a-github-packages-registry/working-with-the-container-registry) | Release containers independently with immutable tags | Separate image path, SHA tags, no runtime secrets in builds |

The main dashboard follows an operator's decisions: current work and missing connections; agent configuration; run history and step details; exact-text approval inbox; finance and enquiry findings; source provenance; outreach permissions/campaigns; content briefs/publications; budgets and audit history. Counts are queried from the database rather than invented activity numbers. Worker-offline, empty evidence, absent SMTP and absent gateway credentials are explicit states.

Known failure modes addressed: repeated reminders after retries; approval of stale text; hallucinated prices and partnerships; public-source prompt injection; source rate violations; SSRF/private network fetches; partial SMTP delivery; source-schema drift; missing credentials; model retirement; timezone differences; mixed currencies; uncontrolled model cost; merging patient and prospect audiences; mistaking a quote for a balance; and silently losing work on a server restart.

Tradeoffs: a focused database queue avoids another paid scheduler/Redis service at this project's scale. This is a domain-specific workflow engine, not the full Temporal or LangGraph runtime. It does not claim arbitrary-code agents, unlimited throughput, autonomous clinical decisions, guaranteed source rights or perfect automatic content verification. The human reviewer is responsible for substantive accuracy and campaign eligibility. Future scaling should partition work streams and use dedicated database privileges; measure queue age and errors before adding workers.

Research sources are links, not copied vendor screenshots or implementation code. The dashboard uses MedBridge's existing DM Sans, navy/green palette, field contrast and capsule buttons.
