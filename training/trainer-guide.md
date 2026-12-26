# About This Trainer Guide

This guide equips facilitators to run the six-week DevSecOps Foundations & Practice cohort: session-by-session timetable, facilitation cues, demo scripts, the misconception table to pre-empt, a troubleshooting matrix for the labs, and grading rubrics. It assumes the companion slide deck, the Student Guide, and the PipelineForge simulator are available to all participants. Author: Sean Wong — Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical Trainer based in Singapore, working at the intersection of agentic AI engineering and cybersecurity operations, helping engineers and technical leaders move from experimental AI pilots to resilient production systems.

# Six-Week Timetable

| Week | Book chapters | Sessions (2 × 2h) | Labs due | Checkpoint |
| --- | --- | --- | --- | --- |
| 1 | Ch. 0–1 | Orientation + Pipeline model | Lab 0, Lab 1 | Draw your pipeline map |
| 2 | Ch. 2–3 | Source control + CI | Lab 2, Lab 3, Lab 4 | Branch protection configured |
| 3 | Ch. 4–5 | Supply chain + analysis | Lab 5, Lab 6 | SBOM produced; 4 flaws found |
| 4 | Ch. 6–7 | Containers/IaC + delivery | Lab 7, Lab 8 | Plan reviewed; gate ladder designed |
| 5 | Ch. 8–9 | Operations + governance | Lab 9, Lab 10 | Alert written; evidence pack |
| 6 | Ch. 10 | Road ahead + Capstone | Capstone | Quarter-in-review presented |

Facilitation rhythm per week: Tuesday session covers the week's chapters with two live demos; Thursday session is lab-first (participants run labs with facilitators circulating), closing with checkpoint quizzes from the portal.

## Week 1 — Orientation and the Pipeline Model

**Teaching goals.** Participants can explain what a stage and a gate are, name the four DORA metrics, and read a blocked-pipeline report.

**Session 1 (2h).** Open with the Merlion Pay story from Chapter 0 — the same release told twice (15 min). Four-Question Framework walkthrough using Chapter 0's box (10 min). Demo 1: run `first-pipeline` live with three seeds; narrate the stage report (20 min). participants install Node and run the CLI in pairs (30 min). Close with Lab 0 kickoff and the worksheet A form (25 min).

**Session 2 (2h).** Pipeline model deep-dive with the commit-journey figure (20 min). Gate threshold arithmetic worked example (25 min). Demo 2: tune a threshold live and re-run; show the verdict flip (15 min). Lab 1 work time (45 min). Checkpoint quiz on the portal (15 min).

## Week 2 — Source Control and Continuous Integration

**Teaching goals.** Participants configure branch protection, explain trunk-based development trade-offs, and fix the three flakiness classes.

**Session 1.** Demo: the stale-approval incident replay — approve a PR, push extra commits, show dismissal (20 min). Signed-commit demo (10 min). Lab 2 (60 min). Flaky test hunt preview (20 min).

**Session 2.** Demo: live-flake a time-dependent test and fix it with clock injection (25 min). Feature flag design walkthrough — the Lab 4 requirements are the spec (20 min). Lab time (60 min). Misconception poll (15 min): "speed vs safety" — collect answers, then show the DORA pairing argument.

## Week 3 — Supply Chain and Analysis

**Teaching goals.** Participants produce and query an SBOM, triage findings with reachability, and find planted secrets including history-only ones.

**Session 1.** SolarWinds story told from the Chapter 4 case study (15 min). Demo: SBOM generation + the standing incident query (25 min). Lab 5 part 1–2 (50 min).

**Session 2.** Demo: the Lab 6 injection review — think aloud as a security reviewer on the four flaws (30 min). Secrets-history hunt technique with TruffleHog (20 min). Lab time (50 min). Thresholds discussion: collect block-rate opinions, compare to the arithmetic (20 min).

## Week 4 — Environments and Progressive Delivery

**Teaching goals.** Participants read a Terraform plan adversarially and design a canary gate ladder including a business metric.

**Session 1.** Demo: the Lab 7 plan review with the three hidden lines (30 min). IaC reconciliation loop with the diagram (20 min). Lab 7 (50 min).

**Session 2.** Demo: `undead-rollback` scenario — watch the settlement gate catch the double-charge (25 min). Expand-migrate-contract walkthrough with Worksheet C (25 min). Lab 8 (55 min). Canary arithmetic mini-exercise (15 min).

## Week 5 — Operations and Governance

**Teaching goals.** Participants write a correct burn-rate alert and produce a clause → control → evidence mapping.

**Session 1.** Certificate-outage case study (15 min). Alert design workshop on whiteboards, then compare to the reference (35 min). Lab 9 steps 1–3 (50 min).

**Session 2.** Tabletop incident: run the 503 scenario with roles (30 min). Compliance-as-code mapping with Lab 10 (40 min). Evidence pack assembly (30 min). Discussion: what your auditor will ask for (20 min).

## Week 6 — Capstone and Certification

**Session 1.** Capstone work with facilitator support (2h). **Session 2.** Participants present their quarter-in-review (10 min each), peer rubric scoring, course retrospective, and next-quarter commitments (2h).

# Demo Scripts (Verbatim Cue Cards)

**Demo D1 — first-pipeline, three seeds.** "Watch the stage report — build, tests, three security stages, verdict. Now seed 7… seed 99. Same stages, different findings: the *shape* is the pipeline; the findings are the risk. Which line would you want at 2 a.m.?"

**Demo D2 — threshold flip.** "This gate is `standard`: criticals block. I flip to `strict` and re-run — blocked, and the report names the exact finding and threshold. Policy as data, not as debate."

**Demo D3 — stale approval.** (Pre-staged repo.) "Approved Friday… watch me push two commits Sunday. Monday merge — notice the platform dismissed the approval and demanded re-review. That setting is fifteen minutes of work that closes the most common review hole."

**Demo D4 — flaky test fix.** "This test fails one run in five. Look at the assertion — 'today'. Inject the clock: `const clock = fixedClock('2026-03-01T09:00Z')`. Twenty runs, twenty greens. Determinism restored."

**Demo D5 — SBOM standing query.** "New advisory lands. Are we affected? One command over the archived SBOM: `jq '.components[] | select(.name=="library-x")'`. Thirty seconds, complete answer. Without the SBOM archive, this is a three-day hunt."

**Demo D6 — canary catches the double-charge.** "Error rate flat… latency flat… and here — settlement delta crossing threshold. Automatic rollback. Technical metrics never saw it; the business metric did."

**Demo D7 — burn-rate alert.** "Budget is 40 minutes a month. This alert fires at 14.4× burn in both windows — worth waking a human. CPU at 85%? Ticket. The page that matters must be the page that is rare."

# Misconception Table (Pre-empt These)

| Misconception | Where it surfaces | Facilitation response |
| --- | --- | --- |
| "DevSecOps = security team does DevOps" | Week 1 discussion | Reframe: expertise embedded in the path everyone travels; zero-specialist teams can practice it |
| "More tools = more security" | Week 3 | Ask what finding a tool surfaces, what the fix costs, who is accountable — the triage triad |
| "Speed and safety trade off" | Weeks 1–2 | DORA pairing argument + the queueing economics; invite them to find a counter-example |
| "Rollback = failure" | Week 4 | Rollback is a first-class feature; unrehearsed rollback plans are the actual failure |
| "Compliance slows delivery" | Week 5 | Pipeline-as-CAB mapping; evidence as side effect of shipping |
| "AI agents just need a good prompt" | Week 6 | Capability separation and containment — the agent threat model from Chapter 10 |

# Troubleshooting Matrix

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `npm ci` fails on lockfile mismatch | Edits to package.json without lockfile update | Regenerate lockfile; explain why `npm ci` refuses — the reproducibility property |
| CLI prints nothing, exit 1 | Scenario name typo | `pipelineforge scenarios` to list; note exit-code contract from Part 5 |
| Findings differ between two machines | Seed not set, or `Math.random()` added to a stage | Grep engine for `Math.random` — must be zero; use `--seed` |
| Sandbox blank in portal iframe | Absolute asset paths in build | Rebuild with `base: "./"`; audit check A-04 catches it |
| Playwright times out on 3D page | WebGL unavailable in CI | The portal's fallback UI should render instead — if not, check the lazy-load error boundary |
| Secret scanner floods PRs with noise | Rule set too broad for the repo | Tune rules (not suppress); run report mode first — Lab 1 arithmetic |
| `terraform plan` shows unexpected replacement | Unpinned AMI/data source | Pin by ID; split the PR — Lab 7 answer key |
| Alert never fires in drills | Wrong window pairing | Both windows AND'ed; re-derive the 14.4× arithmetic — Lab 9 |

# Grading Rubrics

Cohort grading mirrors the workbook: each lab carries its own 10-point rubric (printed in the workbook), checkpoints are graded by the portal automatically, and the Capstone uses the quarter-review rubric. Cohort-level standards:

| Band | Standard |
| --- | --- |
| Distinction | ≥ 90% lab points, all checkpoints passed, capstone evidence pack complete with hashes and an owned next-quarter plan |
| Pass | ≥ 70% lab points, ≥ 80% checkpoints, capstone presented with all six scenario runs |
| Referred | Below pass — recommended: re-run flagged labs with the troubleshooting matrix, re-present in the next cohort window |

Facilitator integrity note: the simulator is deterministic by seed, so any submitted artifact can be reproduced exactly. Treat unreproducible evidence the way an auditor would — as a conversation starter, not a finding.
