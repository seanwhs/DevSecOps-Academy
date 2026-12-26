# Chapter 8 — Operate and Monitor: Observability, SLOs, and Incident Response

:::frame
What — the operations half of the loop: telemetry (logs, metrics, traces), service level objectives, alerting that respects human attention, incident response, and chaos engineering. | Why — some failures only exist in production, and the pipeline's last defense is the ability to see and recover fast. | When — from the first production deployment; observability debt compounds like technical debt. | How — the three signals, SLO budgets that turn reliability into an engineering decision, runbooks that machines can start, and game days that rehearse failure.
:::

## 8.1 Observability: The Three Signals

You cannot operate what you cannot see, and production visibility rests on three complementary signals. **Logs** are the timestamped event stream — the narrative of what happened; structured logging (JSON fields, not prose sentences) makes them searchable. **Metrics** are numeric time series — the aggregate story of how the system is behaving; they are cheap to keep and ideal for alerting. **Traces** are the per-request journeys across service boundaries — the diagnostic that answers "which of the nine services added 400 milliseconds?" Distributed systems generate failures that no single signal can explain; the craft is correlating all three, and the open-source standards (Prometheus for metrics, OpenTelemetry for traces and logs) make the plumbing consistent.

```json
// Structured log beats prose: one grep, one answer
{"ts": "2026-11-04T09:14:22Z", "level": "error",
 "service": "onboard", "request_id": "req-8841",
 "event": "qr_generate_failed", "user_id": "u-2301",
 "error_code": "PAYNOW_TIMEOUT", "retries": 2, "elapsed_ms": 4123}
```

The request ID is the thread that ties the story together: the same ID appears in the web tier's log, the service's log, and the trace, so a midnight responder reconstructs the incident from evidence instead of from memory.

## 8.2 SLOs: Reliability as a Budget

A Service Level Indicator (SLI) measures something users feel; a Service Level Objective (SLO) sets the target for it; the **error budget** is the amount of failure the objective permits. A 99.9% availability SLO over 28 days permits about forty minutes of failure — and that allowance is *spendable*, deliberately. Feature teams may spend budget on riskier releases; when the budget is exhausted, the agreement is that feature work pauses and reliability work takes priority until the budget recovers. This mechanism is what lets "we ship daily" and "we are reliable" coexist as explicit, negotiated numbers instead of a vague culture war.

The alerting discipline follows from the budget: **page a human only for things that burn the budget fast or signal user pain now** (error rate above objective, saturation heading to 100% within the hour); everything else becomes a ticket. The opposite policy — alerting on every CPU spike — produces alert fatigue, and alert fatigue is the mechanism by which real pages get lost in noise. A useful audit question for any alert: "if this fired at 3 a.m., what would the responder do?" If the answer is "nothing until morning," it should not have paged.

## 8.3 Incident Response: The First Hour

Incidents are when the whole ecosystem pays off, and the first hour follows a well-worn pattern worth rehearsing:

- **Declare.** A responder declares the incident, names an incident commander (IC), and starts a timestamped log channel. Declaring costs nothing; failing to declare costs coordination.
- **Stabilize first.** The IC's only job is to restore service — the fastest safe path, usually the rollback from Chapter 7, not root-cause analysis. Diagnosis happens *after* the patient is breathing.
- **Communicate.** A single channel posts updates at a fixed cadence (every 15–30 minutes) to stakeholders; rumors are worse than bad news.
- **Preserve evidence.** Snapshots of dashboards, logs, and configs are taken before they rotate away.
- **Learn.** The blameless postmortem within days asks *how the system allowed* the failure — five-whys on the mechanism, not the person — and every action item gets an owner and a date or it did not happen.

The blameless norm is not a soft courtesy; it is information hygiene. If the postmortem can end someone's career, the postmortem will not contain the truth, and the next identical incident is already scheduled. Teams that punish hide causes; teams that learn fix mechanisms — the difference compounds over years.

:::pitfall Pitfall Trap
The Hero Pipeline. One engineer, Priya, is the only person who knows the deployment system, the on-call rotation, and where the credentials live. When she is on leave, a routine certificate rotation stalls for six hours because "Priya normally handles that." The bus factor is a reliability defect, not a compliment. Fix: runbooks for every recurring operation (executable where possible), an on-call rotation that rotates knowledge rather than concentrating it, and a game day that deliberately runs an operation with Priya's access revoked — the system either works without her or it is not done.
:::

## 8.4 Chaos Engineering: Rehearsing Failure

Chaos engineering is the disciplined practice of injecting controlled failures into a system to verify that its resilience mechanisms actually work — the hypothesis-driven version of turning off a server to see what happens, with blast-radius controls that make it safe. The method is scientific: state a steady-state hypothesis ("users can complete payments while one onboarding instance is down"), inject a fault in a bounded scope, observe whether the hypothesis holds, and stop instantly if user impact appears. Netflix's Chaos Monkey (the historical origin of the practice) killed random production instances so that engineers had to build services that survive them; the open-source successors (Chaos Toolkit, LitmusChaos, and cloud-provider fault-injection services) bring the same discipline to everyone else.

The order of operations matters: run chaos experiments first in staging, on schedule, with explicit abort conditions; take them to production only when the team has automated rollback (Chapter 7) and observability (this chapter) — chaos engineering without observability is not an experiment, it is a wager.

## 8.5 Analytical View: Recovery Beats Prediction

Why invest in recovery instead of perfect prevention? Because the reliability arithmetic favors recovery. Suppose your preventive measures catch 95% of potential failures but recovery takes two hours when something slips through; compare a team that catches 80% but restores in ten minutes. Expected downtime per incident class: the first team spends two hours per escape; the second spends ten minutes. Over a year, the resilient team is *more* reliable despite being "worse" at prevention — and their incidents are smaller and cheaper. This is the argument behind Chapter 1's time-to-restore metric and behind Chapter 7's automatic rollback: in complex systems, failures are a when, not an if, so time-to-recover is the lever with the best return on investment. Prevention buys magnitude reduction; recovery buys tail elimination; mature teams buy both, but never trade recovery for prevention.

## 8.6 What Good Looks Like

- All three signals exist for every service; a request can be traced end-to-end by ID.
- SLOs exist for user-facing outcomes, with error budgets that gate feature risk.
- Pages are reserved for user pain and budget burn; everything else is a ticket.
- Incidents follow declare → stabilize → communicate → preserve → learn, with blameless reviews and owned action items.
- Failure is rehearsed: game days exercise rollbacks, credential rotation, and dependency loss before they happen for real.

:::concept Key Concept
Operations is the right half of the pipeline: structured telemetry across logs, metrics, and traces; SLOs that turn reliability into a spendable budget; alerts that respect human attention; incident response that stabilizes first and blames no one; and chaos experiments that rehearse failure until recovery is muscle memory. The team that recovers in minutes is more reliable than the team that predicts everything — and lives in the same world as the rest of us.
:::
