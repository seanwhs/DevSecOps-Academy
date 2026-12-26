## 0.7 A Worked Example: One Commit Through the Whole Machine

Abstract pipelines stay abstract until you trace a single commit through them, so let us do exactly that. At 09:14 on a Tuesday, Merlion Pay developer Wei Lin pushes a 38-line pull request that adds retry logic to the PayNow QR onboarding endpoint. What follows is the anatomy of eleven minutes of pipeline time — and what each stage actually examined.

:::figure charts/commit-journey.png
An illustrative timeline of one commit through the pipeline — machine stages run in minutes; the single grey bar is the one human wait. Sample data.
:::


09:14:03 — The pull request opens. Because main is protected (Chapter 2), no human could push directly; the platform instantly runs branch protection rules: signed commit present, one review required, stale-review dismissal on. A bot posts a checklist comment linking the policy: reviewers must confirm the error-path behavior and the retry budget.

09:14:40 — The build stage starts. The CI runner checks out a fresh copy, runs `npm ci` against the lockfile, and the TypeScript compiler checks types across the repository. Type checking is the cheapest possible test — it finds, in seconds, that Wei Lin's new `retry()` helper accepts a callback of the wrong signature in one of two call sites. That error would have surfaced eventually in a test, but here it surfaces before any test infrastructure spins up.

09:15:20 — Unit tests run: 1,412 tests in 94 seconds, with coverage reported as a delta on the diff. The retry logic's edge cases (max attempts exhausted, non-idempotent failure) are covered by two tests Wei Lin wrote alongside the change; the coverage bot notes that the 401-response path is *not* covered, and this note later becomes the reviewer's first question.

09:16:55 — Integration tests start a disposable Postgres and Redis via `docker compose`, run 214 tests against them, and tear everything down. One test initially fails — a migration ordering assumption — and Wei Lin pushes a fix at 09:18; the whole pipeline re-runs from scratch rather than resuming, because a resumed run would not prove the combined change is clean.

09:19:30 — The three security stages run in parallel. SAST (Semgrep) reviews the diff: the retry loop interpolates a log message with user input, and a rule flags it as potential log injection. SCA reads the lockfile: no new dependencies, so no new advisories. Secret scanning diffs against known credential formats: clean. Total: about forty seconds, with one finding.

09:20:15 — Wei Lin fixes the log line (structured fields instead of an interpolated string), pushes, and the finding clears on re-run. A colleague reviews — three substantive comments: the uncovered 401 path, a question about whether retry-on-timeout could double-charge, and a link to the team's retry-budget convention. Wei Lin adds a test for the 401 path and a comment documenting the idempotency key that prevents double charges. Review approved at 09:31.

09:33 — Merge to main triggers the same pipeline, plus build of the container image with the Chapter 6 checklist applied, image scan (no criticals), SBOM generation, and an image push tagged with the commit digest. Deployment begins with the 1% canary.

09:44 — Canary gates check error rate and latency against baseline for ten minutes; flat. The deployer promotes to 25%, then 100%. The retry logic reaches its first real user at 09:58 — fifty-two minutes from commit to production, with two automated findings and three human review comments along the way.

Walk through this timeline again and notice the shape of the work: the humans spent their attention on behavior (does a retry double-charge?), and the machines spent theirs on everything mechanical (types, advisories, credential formats, log injection patterns). Neither could have done the other's job well: Wei Lin's reviewer could not have checked 1,412 tests by hand, and no scanner could have asked the double-charge question. The eleven minutes of machine time is not overhead added to human work — it is the reason the human work can be spent on judgment.

## 0.8 Common Misconceptions, Corrected Early

:::figure charts/cartoon-deploy.png
The same release two ways: the zip-file handoff over the wall, and the pipeline both teams can watch. (AI-generated cartoon, illustrative.)
:::

Every discipline carries folklore that blocks newcomers, and DevSecOps has more than most because its vocabulary arrives wrapped in marketing. Four misconceptions are worth correcting now, before they harden.

**"DevSecOps means the security team does DevOps."** No — it means security expertise is *embedded in the path everyone already travels* (scanners, gates, review conventions), not that security specialists learn to run Kubernetes. A team of zero security specialists can practice DevSecOps; a team that treats security as one person's job cannot, at any staffing level.

**"More tools equal more security."** Tools are the cheapest part. An unused scanner dashboard produces no security at all; a single well-tuned rule that developers actually fix on sight produces real security. When evaluating any tool, ask what finding it surfaces, what the fix costs, and who is accountable — the same triage logic as Chapter 5's vulnerability management.

**"Speed and safety trade off."** Chapter 1's metrics exist precisely because this intuition is backwards in practice: slow pipelines hide risk (huge unreviewed changes, stale dependencies) while fast pipelines shrink blast radius. The real trade-off is between speed and *noise* — and noise is managed with thresholds and reachability, not with slowness.

**"We'll add security after we find product-market fit."** Every practice in this book is cheaper to adopt early than late, but none is as cheap to adopt late as teams fear, either. The honest framing: start with the two hours of work that prevent catastrophe (branch protection, secret scanning) and grow the rest on the Chapter 10 schedule. Retrofitting is possible; pretending the debt does not exist is not.

## 0.9 Deep-Dive: Why Automation Changes the Failure Distribution

For the formally minded, the deepest reason for this book's approach is a distributional one. Human-performed checks have highly variable execution: the same reviewer under different deadline pressure performs differently, and the same checklist gets different attention at 11 p.m. Machine-performed checks are constant: the rule fires or it does not, identically, every time. When you move a check from humans to machines, you do not just save labor — you replace a heavy-tailed distribution of enforcement quality with a point mass. Heavy tails are where breaches live: every famous post-incident report describes a check that *was technically in place* but was executed carelessly that day.

This is also why "we have a policy" claims deserve skepticism until they are expressed as gates. A policy in a PDF is a distribution over human diligence; a policy as a gate is a constant. Governance frameworks (Chapter 9) increasingly recognize this by asking for *evidence of operation* rather than *evidence of documentation* — the machine-checked world is simply easier to audit. When you later design your own gates, keep this property sacred: a gate must be deterministic, transparent (failure messages a human can act on), and fast enough that nobody is tempted to route around it. Break any of the three and the heavy tail creeps back in.
