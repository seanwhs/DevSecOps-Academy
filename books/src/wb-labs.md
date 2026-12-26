# Lab 0 — Draw the Journey: Mapping a Real Release

**Objective.** Reconstruct the full journey of one real (or realistic) change from commit to production, and identify where the waiting happens.

**Prerequisites.** Chapter 0 and Chapter 1 of the main book.

**Time.** 90 minutes.

**Steps.**

1. Choose one recent change at your workplace (or use the Merlion Pay scenario in the Answer Key if you are studying alone). Ideally pick one that went slightly wrong — imperfection makes the map honest.
2. List every stage the change passed through, in order. For each stage record: who performs it, what tool (if any) supports it, and what artifact or verdict it produces.
3. For every *gap* between stages, estimate two numbers: how long work typically waits there (calendar time), and how often work comes back (rework rate). Estimates are fine; write down that they are estimates.
4. Draw the map as boxes and arrows. Mark each waiting arrow in red and each automated stage in green.
5. Compute the share of total elapsed time spent waiting (not working). Most teams find it exceeds 80 percent.
6. Write down the two waiting arrows you would attack first, and why.

**Checkpoint.** (a) What is the difference between a stage and a gate? (b) Why do waiting arrows dominate lead time even when every stage is fast? (c) Which two metrics must improve together for an improvement to be real?

**Rubric.** Complete map with stages, artifacts, and wait estimates (4 points); waiting arrows identified and quantified (3 points); prioritized attack plan with reasoning (3 points).

# Lab 1 — PipelineForge First Run: Stages, Gates, and a Blocked Build

**Objective.** Run the PipelineForge simulator end to end, read a blocked-pipeline report, and tune one gate threshold.

**Prerequisites.** Chapter 1; Lab 0. Node.js 22+ installed.

**Time.** 60 minutes.

**Steps.**

1. From the repository's `app/` folder, run `npx tsx src/cli.js run --scenario first-pipeline --seed 42` (or `npm run build:cli && node dist-cli/cli.js run --scenario first-pipeline --seed 42` after building).
2. Read the output report: each stage prints its duration, artifact digest, and verdict. Identify the stage that blocked the run and the exact message it produced.
3. Open `src/engine/policies.ts` and find the gate policy for the failing stage. Lower or raise the threshold as the report suggests, re-run, and confirm the verdict changes.
4. Run the same scenario with three different seeds (`--seed 7`, `--seed 42`, `--seed 99`) and note which findings are deterministic and which vary.
5. Export the last run as JSON (`--out run.json`) and find the artifact digests — verify the same source produces the same digest for a fixed seed.

**Checkpoint.** (a) What made the failing stage's message actionable? (b) Why does the simulator use seeded randomness? (c) What is the artifact digest used for downstream?

**Rubric.** Successful run and correct identification of the blocking gate (3 points); threshold change with verified new verdict (3 points); digest determinism explained (2 points); JSON export interpreted (2 points).

# Lab 2 — Protect the Front Door: Branch Protection Drill

**Objective.** Configure a repository (real or sandboxed) with the full protection set from Chapter 2 and attempt to bypass it, to see the enforcement work.

**Prerequisites.** Chapter 2.

**Time.** 60 minutes.

**Steps.**

1. Create a scratch repository (a private one on your hosting platform, or a local bare repository with hooks to simulate the checks).
2. Configure branch protection on `main`: required checks `build`, `unit-tests`, `sast`, `secret-scan`; at least one review; stale-review dismissal; linear history; signed commits if your platform supports them.
3. Attempt a direct push to `main`. Capture the rejection message.
4. Open a pull request with a 5-line change and one with a deliberate 400-line change. Record how the review experience differs.
5. Push an additional commit to the approved pull request and observe the stale-review dismissal.
6. Write a one-paragraph team policy summarizing which settings you would enable on a real production repository and which you would leave off, with reasons.

**Checkpoint.** (a) Why is `dismiss_stale_reviews` load-bearing? (b) What does linear history buy for `git bisect`? (c) Which protection setting would you fight hardest to keep, and why?

**Rubric.** Protection configured with all required checks (4 points); bypass attempts documented with captured rejections (3 points); policy paragraph with justified trade-offs (3 points).

# Lab 3 — The Flaky Test Hunt

**Objective.** Diagnose and fix three classes of test flakiness: shared state, time dependence, and resource collision.

**Prerequisites.** Chapter 3; working knowledge of the test framework of your choice.

**Time.** 90 minutes.

**Steps.**

1. Open `app/src/tests/fixtures/flaky-suite/` (or your own quarantined tests) and run the suite 20 times, recording failures. Identify the flaky tests.
2. Classify each flaky test: shared state, time dependence, port/resource collision, or order dependence.
3. Fix the shared-state case using per-test transaction rollback or factory reset. Prove the fix with 20 clean runs.
4. Fix the time-dependent case by injecting a clock. Prove the fix the same way.
5. Fix the collision case by switching to ephemeral ports or unique resource names.
6. Write the quarantine policy you would adopt: who quarantines, who fixes, and by when.

**Checkpoint.** (a) Why is a retry button worse than a quarantine? (b) What is the failure-class advantage — why fix by class rather than by test? (c) What metric proves the campaign worked?

**Rubric.** Flakiness reproduced and classified (3 points); three fixes each verified with repeated runs (4 points); quarantine policy written (2 points); metric identified (1 point).

# Lab 4 — Feature Flag From Scratch

**Objective.** Implement a minimal deterministic feature-flag service with kill switch, default deny, and audit logging; then retire a flag safely.

**Prerequisites.** Chapter 3; Lab 3.

**Time.** 90 minutes.

**Steps.**

1. Implement `isEnabled(flag, userId)` with the deterministic hash-bucket rollout from Chapter 3, including the flag name in the hash input.
2. Add the kill switch: `enabled=false` must short-circuit before the hash, even for corrupt rollout values.
3. Add default deny for unknown flags and fail-closed behavior on config errors (serve last-known-good from cache).
4. Add an audit log write on every flag change (who, when, old→new).
5. Write the tests: determinism per user, kill-switch precedence, unknown-flag behavior, and config-failure behavior.
6. Write the removal plan for a flag past its expiry: the PR deletes the switch, both branches, and the config; a CI check greps for the flag name and fails if it still appears.

**Checkpoint.** (a) Why include the flag name in the hash? (b) What makes the kill switch trustworthy? (c) Why is flag removal a tracked task with a verification check?

**Rubric.** Correct deterministic rollout (3 points); kill switch + default deny + fail closed with tests (4 points); audit logging (1 point); removal plan with CI check (2 points).

# Lab 5 — Supply Chain Audit: SBOM, SCA, and Secret Hunt

**Objective.** Generate an SBOM for a real project, triage SCA findings with reachability, and hunt planted secrets — including one in history.

**Prerequisites.** Chapter 4; Lab 1.

**Time.** 2 hours.

**Steps.**

1. Run an SCA scan on the `app/` project (or your own). Record findings with severity and whether a fixed version exists.
2. Generate an SBOM (Syft or the PipelineForge `sbom` command) and answer: how many total components, how many are transitive? Save the SBOM with the lab deliverables.
3. Open `app/src/tests/fixtures/secrets-lab/` — three secrets are planted in working-tree files and one exists only in Git history. Find all four (use TruffleHog or detect-secrets with history scanning).
4. For each finding, write the correct response: rotate/revoke, fix the code path, or tune the scanner rule.
5. Write the standing query your team would run during a future advisory incident, given the SBOM archive: one command that answers "are we affected?"

**Checkpoint.** (a) Why is rotation, not deletion, the response to a leaked secret? (b) What does reachability change about a finding's priority? (c) Why must the SBOM be archived per release rather than generated ad hoc?

**Rubric.** SCA + SBOM produced and interpreted (3 points); all four planted secrets found with correct responses (4 points); standing incident query written (2 points); transitive dependency analysis (1 point).

# Lab 6 — Pitfall Trap: The Injection Review

**Objective.** Find four planted flaws in a realistic 47-line password-reset diff before a simulated SAST gate rejects it.

**Prerequisites.** Chapter 5.

**Time.** 60 minutes.

**Steps.**

1. Open `app/src/tests/fixtures/pitfall-reset-diff.ts` and review it as a security reviewer: account enumeration, token generation, URL construction, and rate limiting are the four areas to scrutinize.
2. For each flaw found, write: the attack that exploits it, the one-line fix, and the SAST rule (or review convention) that would catch it forever.
3. Run `pipelineforge run --scenario scanner-noise` and compare: the simulator's SAST stage reports the same four findings plus noise. Classify each simulator finding as true or false positive.
4. Write the two rule-tuning changes that would remove the noise without losing the true positives.

**Checkpoint.** (a) Why is `Math.random()` unacceptable for tokens? (b) What is the host-header injection attack, in one sentence? (c) What is the difference between suppressing a finding and tuning a rule?

**Rubric.** All four flaws found with attacks and fixes (5 points); simulator findings correctly classified (3 points); rule-tuning changes justified (2 points).

# Lab 7 — Reading a Terraform Plan Like a Reviewer

**Objective.** Catch the three dangerous lines hidden in a plausible infrastructure plan diff.

**Prerequisites.** Chapter 6.

**Time.** 60 minutes.

**Steps.**

1. Open the plan excerpt in `app/src/tests/fixtures/plan-review.txt`.
2. Identify every line that does not match the pull request's stated intent ("bump instance size"). For each: classify (unexpected replacement, security regression, hygiene) and write the fix.
3. Write the Checkov-style policy that would have failed this plan automatically (public database port rule).
4. For the replacement line, write the sequencing decision: how would you split this pull request so the replacement is deliberate and scheduled?

**Checkpoint.** (a) Why is an in-place update different from a replacement in risk? (b) What makes a plan line "expected"? (c) Where should the 0.0.0.0/0 rule live so it protects every future plan?

**Rubric.** All three dangerous lines found and classified (4 points); policy written (3 points); PR sequencing decision justified (3 points).

# Lab 8 — Canary Gates and the Success-Shaped Failure

**Objective.** Design the gate set for a canary deployment of a payments-batch change, including the business-metric gate that catches double-charging.

**Prerequisites.** Chapters 3 and 7.

**Time.** 90 minutes.

**Steps.**

1. Run `pipelineforge run --scenario undead-rollback --seed 42` and observe the canary stage: technical metrics stay flat while the settlement gate drifts. Note the moment automatic rollback fires.
2. Design the gate ladder for the release: technical gates (error rate, latency), and the business gate (net settlement delta per merchant, with a +2σ threshold).
3. Write the declarative policy YAML for the ladder: exposure steps, wait windows, gate conditions, and `on_gate_failure: rollback`.
4. Answer the sequencing question: the change touched both code and a schema migration — write the expand-migrate-contract plan with the measurement that gates each phase.
5. Compute: for 500,000 daily payment events and a 1% canary, how many events does the canary see in a 10-minute window, and what defect rate does that give you the power to detect? State your assumptions.

**Checkpoint.** (a) Why do technical gates miss double-charging? (b) What makes automatic rollback the *default* failure response? (c) What does the arithmetic in step 5 tell you about canary sizing for low-traffic services?

**Rubric.** Scenario run and observed drift (2 points); complete gate ladder with business gate (3 points); declarative policy (2 points); expand-migrate-contract plan with measurements (2 points); detection arithmetic (1 point).

# Lab 9 — The 3 a.m. Drill: Alerting and Incident Response

**Objective.** Write a burn-rate alert that pages only when it should, then run a tabletop incident using the declare → stabilize → communicate rhythm.

**Prerequisites.** Chapter 8.

**Time.** 2 hours.

**Steps.**

1. Given the SLO from the main book (99.9% over 28 days), compute the error budget in minutes and verify the 14.4× and 3× burn multipliers against the "worth waking a human" line (2% of budget per page).
2. Write the alert definition (both windows, both multipliers), including the alert text: burn rates, budget remaining, runbook link, and the three likely causes.
3. Classify these as page or ticket, with reasons: CPU at 85% for an hour; error rate 5× burn for 30 minutes; certificate expiry in 20 days; p99 latency doubled but below SLO.
4. Run the tabletop: the onboarding API returns 503 for all traffic. Declare the incident, name the IC, write the first three log entries, choose the stabilization action, and draft the stakeholder update.
5. Write the blameless postmortem skeleton for the tabletop: timeline, contributing factors (mechanism, not person), and two owned action items with dates.

**Checkpoint.** (a) What makes an alert page-worthy by the budget-burn test? (b) Why does stabilization precede diagnosis? (c) What makes a postmortem blameless in practice, not just in name?

**Rubric.** Budget arithmetic verified (3 points); alert definition complete and correctly routed (3 points); tabletop executed with all five beats (3 points); postmortem mechanism-focused (1 point).

# Lab 10 — Evidence Quarter: Compliance-as-Code Rehearsal

**Objective.** Map a supervisory-style requirement to pipeline controls and produce the evidence pack for a simulated audit.

**Prerequisites.** Chapter 9; Labs 1, 5, 8.

**Time.** 2 hours.

**Steps.**

1. Take the five clauses from the main book's Section 9.8 worked example (tested, authorized, traceable, recoverable, accountable risk) and map each to a concrete control and its evidence artifact, in the clause → control → evidence table format.
2. Find one orphan control in your own project (a scanner or check that maps to no clause) and one orphan clause (a claim with no control). Resolve each: retire the orphan control, write an expiring accepted-risk for the orphan clause.
3. Run `pipelineforge run --scenario audit-week --seed 42` and use its generated artifacts (approvals, scan results, SBOM, drill report) to assemble a one-page evidence pack with hashes recorded.
4. Write the quarterly evidence rehearsal checklist: restore and verify a sample, re-hash, confirm legibility.

**Checkpoint.** (a) What makes evidence tamper-evident? (b) What is an orphan control and why is it a cost? (c) Why must accepted risks carry expiry dates?

**Rubric.** Complete clause → control → evidence mapping (4 points); orphan analysis with resolutions (2 points); evidence pack with hashes (3 points); rehearsal checklist (1 point).

# Capstone Project — The Simulated Adoption Quarter

**Objective.** Run the full Chapter 10 adoption plan against the PipelineForge simulator, producing the artifacts a real quarter would produce.

**Prerequisites.** All labs.

**Time.** One afternoon (approximately 4 hours).

**Steps.**

1. **Weeks 1–2 (map and measure).** Run `first-pipeline` with three seeds; record the four DORA metrics the simulator reports as your baseline. Draw the pipeline map from the stage report.
2. **Weeks 3–4 (front door).** Apply the strictest policy profile (`--policy strict`) and re-run; capture which gates now block and write the override policy (who, expiry, audit).
3. **Weeks 5–8 (verdicts).** Run `supply-chain` and `scanner-noise`; tune thresholds until the block rate matches the arithmetic from Chapter 1's worked example; record the final policy JSON.
4. **Weeks 9–10 (environments).** Run `snowflake-env`; fix the drift findings by rewriting the "manual" steps as declarations (the simulator accepts a repaired plan file) and re-run to green.
5. **Weeks 11–12 (progressive delivery).** Run `undead-rollback`; verify automatic rollback fires; then run `blind-ops` and add the missing telemetry stages until the SLO burn alert appears in the report.
6. **Standing (governance).** Run `audit-week` and assemble the final evidence pack. Write a one-page "quarter in review": metrics before/after, gates added, incidents caught by gates, and the next quarter's top three investments.

**Deliverables.** A folder containing: the baseline and final pipeline maps, the policy JSON files from each scenario, the incident caught by a gate (screenshot or JSON), the evidence pack, and the one-page review.

**Rubric.** Baseline and final metrics reported (3 points); per-scenario policies justified (4 points); evidence pack complete with hashes (2 points); review document with owned next steps (1 point).
