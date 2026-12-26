# Chapter 1 — The Pipeline Mental Model: Stages, Gates, and Flow

:::frame
What — the anatomy of a delivery pipeline: stations, gates, artifacts, and the flow metrics that tell you whether it works. | Why — you cannot improve a delivery system you cannot see; the pipeline is the map. | When — when you design a new pipeline, argue about "why is deploy slow," or set improvement goals. | How — model your real process as stages and gates, then measure it with four delivery metrics.
:::

## 1.1 From Ritual to Assembly Line

In Chapter 0 you saw a release change from a Friday ritual into an automated journey. This chapter gives that journey a precise shape, because the shape is what you improve. A **pipeline** is a sequence of automated stages that a change passes through between "developer commits code" and "the change serves real users." Each stage does one kind of checking or building, and each stage either passes the change along with an artifact attached, or rejects it with a reason a human can act on.

A **stage** is where work happens: compile, test, scan, package, deploy. A **gate** is a decision between stages: the change must meet a defined condition before continuing. Gates are where most DevSecOps arguments happen, because a gate is a policy expressed as code. "No critical vulnerability may reach staging" is a wish; "the SCA stage fails if any dependency has a CVSS score above 9.0 and no approved exception" is a gate. The difference matters: wishes get renegotiated quietly under deadline pressure, while gates fail loudly, identically, every time.

Consider Merlion Pay's payment-service pipeline after its first quarter of improvement. A commit enters at source control, where every change arrives as a pull request with at least one reviewer. The build stage compiles the TypeScript service into a container image and fails on any type error. The test stage runs unit tests, then spins up a disposable database and runs integration tests. Three security stages follow in parallel: static analysis of Merlion's own code, software-composition analysis of its dependencies, and secret scanning of the diff. If all pass, the image is signed and pushed to the registry; delivery deploys it first to a staging environment, then, gated on a human approval and healthy staging metrics, to production. Total elapsed time: eleven minutes for the automated part.

Eleven minutes is the point. Before, releases took three weeks of calendar time and a full evening of human labor. Now the expensive human attention is spent exactly where judgment is needed — reviewing the ten-line change and clicking "approve" — and everything mechanical happens in minutes, identically, at 9 a.m. or 11 p.m.

## 1.2 The Four Metrics That Matter

You cannot argue about pipelines without numbers, and four have become the de facto standard because they measure both speed and stability. The industry owes the framing largely to the research program published as *Accelerate* (Forsgren, Humble, and Kim), and the four metrics are often called DORA metrics after the research program that continues them.

| Metric | What it measures | Why leaders care |
| --- | --- | --- |
| Deployment frequency | How often you release to production | Small frequent releases are easier to debug and roll back |
| Lead time for changes | Time from commit to running in production | Long lead times mean slow feedback and stale risk |
| Change failure rate | Share of deployments causing incidents or requiring rollback | Quality signal that guards against "fast but broken" |
| Time to restore (MTTR) | How quickly service recovers after a failure | Resilience is a feature, not an accident |

:::figure charts/dora-maturity.png
The four delivery metrics plotted as an illustrative maturity journey — sample data, not a measurement of any real team.
:::

Two of these metrics reward speed (frequency, lead time) and two reward stability (failure rate, restore time). Teams that improve one pair while silently wrecking the other have not improved anything. The classic trap is "we deploy daily now" paired with a change failure rate of 40 percent — that is not continuous delivery, that is continuous breakage. When you set improvement targets, always pair one speed metric with one stability metric, and let the security gates from Chapter 0 ride along: a well-tuned scanner set fails fast in minutes, so it improves lead time far less than a week of manual review ever did.

An analytical way to see this: the pipeline is a queueing system. Lead time is dominated not by the length of any single stage but by the wait time between stages — a PR that sits unreviewed for two days has already lost more time than every automated check combined. This is why Chapter 2 will spend so much effort on small pull requests: they shrink both review time and blast radius.

## 1.3 Gates: Policy as Code

A gate belongs in the pipeline only if a machine can evaluate it. That constraint sounds limiting, but it forces clarity: every security policy you care about must be phrased as a checkable condition. The most common gate families, in the order teams usually adopt them:

- **Correctness gates**: all tests pass; the build is reproducible; the image builds from a clean checkout, not the developer's laptop state.
- **Security gates**: no new critical SAST findings; no vulnerable dependency without an approved, expiring exception; no secrets in the diff.
- **Provenance gates**: the artifact was built by the pipeline (not pushed by hand), signed, and traceable to a specific commit — the idea formalized in frameworks like SLSA.
- **Operational gates**: staging health checks passed; canary metrics flat; a human approved for this particular "sensitive" change type.

The craft is choosing threshold values. Set the SAST gate to fail on *any* finding and you drown the team in noise — within a month, someone adds a blanket suppression and the gate becomes decoration. Set it to fail only on *critical* findings and medium ones accumulate silently. The practical compromise most mature teams land on: fail the build on new critical and high findings; file medium findings as tracked issues with an owner and a deadline; suppress low findings unless they match a known-bad pattern. Thresholds are policy, so review them on a schedule — quarterly works well — rather than in the moment a release is blocked.

:::pitfall Pitfall Trap
The Weakest Gate. A team sets a strict gate, hits deadline pressure, and adds an "override" button that any developer can click. Within weeks, overrides become the normal path and the gate exists only as theater. Fix: overrides must exist (reality demands them) but be rare, expensive, and loud — approval by a second role, a mandatory expiry date, and an audit log entry reviewed in the team's retrospective. If overrides exceed a few percent of builds, the thresholds are wrong, not the team.
:::

## 1.4 Flow Economics: Why Fast Feedback Is Cheap

There is an engineering reason fast feedback beats thorough-slow feedback, and it is worth the analytical detour. Suppose a defect is introduced at time T and discovered at time T+D. Everything discovered in between is now suspect: code written after the defect may depend on the buggy behavior, tests may have been written against the wrong expectation, and the reviewer who could have caught it has context-switched elsewhere. The cost of a defect grows with D — often superlinearly, because rework compounds. A pipeline that gives verdicts in minutes keeps D small enough that the author fixes their own mistake while it is still fresh; a pipeline that takes days teaches people to batch changes "to make the wait worth it," which inflates every subsequent risk.

This is also the economic argument for the "Sec" stages specifically. Manual security review before launch is a queue with a lead time of days or weeks; automated SAST/SCA/secret stages add seconds. Moving the check earlier does not just find the bug when it is cheaper — it removes a whole queue from the delivery path. When you hear "security slows us down," the accurate retort is that badly-embedded security slows teams down; well-embedded security is a few minutes of automation replacing days of review queue.

## 1.5 Designing Your First Pipeline Map

In the workbook lab for this chapter you will draw your own pipeline map, and the exercise is worth doing in real life even before the lab. Take a real recent change at your workplace — ideally one that went slightly wrong — and reconstruct its journey: every handoff, every wait, every spreadsheet nobody admits to maintaining. Draw it as boxes and arrows with two numbers per arrow: how long work waits there (calendar time), and how often work comes back (rework rate). You will usually find that 80 percent of elapsed time sits in two or three waiting arrows, and those are exactly the arrows an automated stage can delete.

:::concept Key Concept
A pipeline is a series of automated stages connected by machine-evaluated gates. Measure it with deployment frequency, lead time, change failure rate, and time to restore — in pairs, so speed cannot silently sacrifice stability. The pipeline exists to make the fast path and the safe path identical; every human-only wait arrow you can replace with an automated stage is a win for both.
:::
