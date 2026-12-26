# Chapter 7 — Continuous Delivery and Progressive Deployment

:::frame
What — getting verified artifacts to users safely: deployment strategies (blue-green, canary, rolling), release safety nets (health checks, rollback, progressive exposure), and the operational adages that make deployments boring. | Why — the deployment moment concentrates all risk; a repeatable, reversible mechanism turns it from an event into a non-event. | When — once CI produces trusted artifacts, which by this book's Chapter 3 is always. | How — automate the path, deploy the same immutable image everywhere, expose progressively, and roll back by default.
:::

## 7.1 Delivery, Deployment, and the Difference That Matters

Continuous Delivery (CD) means every change that passes CI is automatically packaged and proven deployable — ready to ship at the push of a button, or in continuous deployment, shipped automatically with no button at all. The distinction is organizational, not technical: the pipeline is identical, and the choice of where the human approval sits is a risk decision. A bank may keep the button for production (and Chapter 9 will discuss why supervisory expectations often ask for it); a content website may delete the button entirely and trust its gates. What neither can do is keep the button *and* treat each press as a hand-built ritual — the button must trigger the same automated path every time.

The foundation was laid in Chapter 3: **build once, promote everywhere.** The same image digest flows dev → staging → production, with environment differences expressed as configuration, never as rebuilds. Deployment becomes a movement of known bytes between known environments — reversible by construction, because the previous digest is still sitting in the registry.

## 7.2 Deployment Strategies for Real Systems

The textbook strategies differ in how they handle the transition moment, and each maps to a different risk appetite:

| Strategy | Mechanism | Strength | Cost |
| --- | --- | --- | --- |
| Rolling | Replace instances gradually | Simple, no doubling of fleet | Mixed versions briefly coexist |
| Blue-green | Two full stacks; switch traffic atomically | Instant rollback (flip back) | Double capacity during release |
| Canary | Route a small slice (1–5%) to the new version | Real-user signal before full blast radius | Needs metric plumbing per version |
| Dark launch / shadow | New version receives mirrored traffic, responses discarded | Tests production load safely | Infrastructure and care to avoid user impact |

The adages from the continuous-deployment literature compress decades of operations scar tissue, and four deserve quotation because they shape daily decisions. **If it hurts, do it more often** — pain in deployment signals missing automation, and frequency forces the fix. **Small batches are less risky** — the arithmetic from Chapters 1–2 applies at deploy time too. **Rollbacks are a first-class feature, not an apology** — design them, drill them, measure them (a rollback should take minutes and require no human heroics). **Deployments should be boring** — if anyone needs adrenaline to ship, the mechanism is not done.

## 7.3 The Safety Net: Health Checks, Gates, and Progressive Exposure

A deployment is not one action but a sequence of verification gates, each with a defined failure behavior:

```yaml
# Progressive delivery policy (declarative excerpt)
deploy:
  strategy: canary
  steps:
    - expose: 1%
      wait: 10m
      gates:
        - error_rate_delta_below: 0.5%    # vs. baseline version
        - p99_latency_delta_below: 15%
    - expose: 25%
      wait: 30m
      gates: [same-as-before]
    - expose: 100%
  on_gate_failure: rollback   # automatic; humans are notified, not consulted
```

The gates compare the new version against the baseline on metrics that matter to users, not to machines: error rate, latency percentiles, and a business metric (successful payments, for Merlion Pay) that catches the failure mode where everything is "healthy" and nobody can pay. Automatic rollback on gate failure is the crucial, culturally difficult step — most teams start with "notify and wait for a human," and the failed deployment at 2 a.m. waits for a human who is asleep. The design principle is simple: **make the safe action the default action.** If the first response to a bad canary is an automatic revert, the worst case of a bad release is a ten-minute footnote, not a nine-hour incident.

Progressive exposure also applies to features, not just binaries: Chapter 3's flags let a release go from 0% → 5% → 100% of users, decoupled from deployments. The two mechanisms compose: deploy the artifact to 1% of infrastructure (canary), then release the feature to 1% of users (flag), and each dimension is controlled independently — which is why "what changed?" during an incident has a bounded answer.

## 7.4 Database Migrations: The Sharp Edge

Most deployment disasters are actually schema-change disasters. Code is stateless and instant to roll back; data is stateful and forever. The survivable pattern is **expand-migrate-contract**: add the new column and write to both representations (expand); migrate the application to use it (migrate); only later, after the old representation is provably unused, remove it (contract). Each step is independently deployable and reversible, and the dangerous moment — where old code meets new schema — never occurs. Rollback of the code is always safe because the schema tolerates both versions during the transition. The workbook lab for this chapter asks you to sequence a risky migration this way, and the answer key explains what breaks when each step is skipped.

:::pitfall Pitfall Trap
The Undead Rollback. A team's rollback plan exists as a runbook wiki page: "restore DB backup, redeploy vN-1, invalidate cache." In the drill, the restore takes forty minutes, the backup is six hours old, the redeploy fails because the newer migration already ran, and the cache holds serialized objects the old code cannot read. Nobody had executed the page for two years. Fix: rollbacks must be rehearsed on a schedule like fire drills — automated where possible (registry pin to previous digest, migration-aware expand/contract schemas), measured for duration, and reviewed after every drill. An unrehearsed rollback plan is fiction with good intentions.
:::

## 7.5 Analytical View: Deploy Risk Is a Frequency Problem

Intuition says deploying less often is safer — fewer events, fewer chances to break. The engineering record says the opposite, and the arithmetic explains why. If each deployment carries an independent failure probability p, the risk of *any given* release window scales with the number of changes bundled in it, because defects ride on changes. A quarterly release bundles a quarter's changes; its failure probability is far higher than a daily release's, and when it fails, the culprit set is a quarter wide — recovery means debugging an ocean. Daily deploys have small p and, critically, a tiny culprit set. The team that deploys twenty small changes on Monday knows which one broke by Monday lunch. Risk per unit of *delivered value* falls with frequency, not rises; the "safe" quarterly march is the riskiest schedule most teams run.

## 7.6 What Good Looks Like

- One immutable artifact per release, promoted — never rebuilt — across environments.
- Deployments trigger a gate ladder (health → canary metrics → progressive exposure) with automatic rollback as the default failure response.
- Schema changes follow expand-migrate-contract; every step is reversible.
- Rollbacks are automated, rehearsed, and timed; the last drill's numbers are known.
- Deployment frequency is a dial the team controls with flags, not an event anyone dreads.

:::concept Key Concept
Continuous delivery makes deployment a mechanical promotion of a known artifact through verification gates, with progressive exposure limiting blast radius and automatic rollback making the safe path the default path. Database changes follow expand-migrate-contract so that every step of every release is individually reversible — and because deployment risk falls with frequency, the boring, frequent release is also the safest one.
:::
