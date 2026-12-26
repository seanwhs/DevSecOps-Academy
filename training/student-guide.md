# Welcome to the Cohort

This Student Guide is your weekly companion for the six-week DevSecOps Foundations & Practice cohort: what to prepare, what each week covers, which labs are due, the checkpoints you must pass, the glossary you will be tested on, and the action plan that turns the course into change at your workplace. Your trainer is Sean Wong — Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical Trainer based in Singapore, whose work focuses on secure, AI-augmented systems for high-stakes environments.

# Preparation Checklist (Complete Before Week 1)

- [ ] Install Node.js 22 LTS or newer (`node -v` to verify).
- [ ] Clone the course repository and run, inside `app/`: `npm ci`, `npm test`, then `node dist-cli/cli.js run --scenario first-pipeline --seed 42` (build first if needed: `npm run build`).
- [ ] Open the learning portal (from the repository's `website/` folder, or the deployed GitHub Pages URL) and find three things: the Library, the Live Demo, and your Mastery Tracker.
- [ ] Skim the main book's Chapter 0 — the rest of week 1 assumes its vocabulary.
- [ ] Bookmark the Companion Workbook; Labs 0 and 1 are due in week 1.
- [ ] Bring one real release story from your workplace (good or bad) — week 1's exercises use it.

# Week 1 — Orientation and the Pipeline Mental Model

**You will learn.** How modern software ships, what a stage and a gate are, and the four delivery metrics (deployment frequency, lead time, change failure rate, time to restore).

**Summary.** DevSecOps = DevOps with automated security woven into every pipeline station. The test of success: the fast path and the safe path are the same path. Pipelines are measured in metric *pairs* so speed cannot silently sacrifice stability, and lead time is dominated by waiting between stages — not by stage duration.

**Due.** Lab 0 (map a real release journey), Lab 1 (PipelineForge first run, threshold flip, three seeds).

**Checkpoint.** You can: explain stage vs gate; compute wait share from a pipeline map; state why the two DORA pairs must improve together.

# Week 2 — Source Control and Continuous Integration

**You will learn.** Branch protection that turns policy into machine-enforced reality; trunk-based development and why small PRs win; the test pyramid and determinism; feature flags that decouple shipping from releasing.

**Summary.** The repository is the contract between your team, your pipeline, and your auditors. `dismiss_stale_reviews`, required checks, and signed commits close the most common holes for minutes of effort. Flaky tests are quarantine-and-fix-by-class, never retry. Flags are code: tested, expiring, and removed on schedule.

**Due.** Lab 2 (branch protection drill), Lab 3 (flaky test hunt), Lab 4 (feature flag from scratch).

**Checkpoint.** You can: configure protection on a repo; classify a flaky test and name its fix class; implement a deterministic rollout with kill switch and default deny.

# Week 3 — Supply Chain and Analysis

**You will learn.** SCA, SBOMs, and secret scanning (Chapter 4); SAST, DAST, and vulnerability management (Chapter 5).

**Summary.** Most of your software is other people's code: pin everything, minimize dependencies, update in small steps, scan always. An SBOM turns "are we affected?" into a query; reachability turns severity noise into priorities; rotation — not deletion — answers a leaked secret. SAST reads the code you wrote; DAST probes the system you run; vulnerability management converts findings into owned, dated, verified fixes.

**Due.** Lab 5 (supply chain audit, four planted secrets), Lab 6 (injection review pitfall trap).

**Checkpoint.** You can: run the standing incident query against an SBOM; find a history-only secret; classify all four flaws in the reset-password diff with one-line fixes.

# Week 4 — Environments and Progressive Delivery

**You will learn.** Container and IaC discipline (Chapter 6); deployment strategies, canary gates, and expand-migrate-contract (Chapter 7).

**Summary.** Images are pinned, minimal, non-root, and scanned once, promoted everywhere. Environments are declarations: rebuildable from a repository, drift-alarmed, and reviewed through `terraform plan`. Deployments are mechanical promotions through gate ladders with automatic rollback as the default failure response; database changes follow expand-migrate-contract so every beat is reversible. Success-shaped failures need business-metric gates.

**Due.** Lab 7 (plan review pitfall trap), Lab 8 (canary gates and migration sequencing).

**Checkpoint.** You can: find the three dangerous lines in a plan diff; write a gate ladder with a business gate; sequence a risky migration with measurements between phases.

# Week 5 — Operations and Governance

**You will learn.** Telemetry, SLOs, burn-rate alerting, incident response, chaos drills (Chapter 8); compliance-as-code and evidence (Chapter 9).

**Summary.** Three signals (logs, metrics, traces); pages are for user pain and budget burn — the page that matters must be the page that is rare. Incidents follow declare → stabilize → communicate → preserve → learn, blamelessly. In regulated environments the pipeline *is* the compliance engine: controls as code, evidence as CI artifacts, risks as owned work with expiring acceptances.

**Due.** Lab 9 (burn-rate alert + tabletop incident), Lab 10 (evidence quarter).

**Checkpoint.** You can: derive the 40-minute budget and the 14.4×/3× alert windows; route five candidate alerts page-vs-ticket; assemble an evidence pack with hashes.

# Week 6 — The Road Ahead and Capstone

**You will learn.** MLOps and agentic AI in the pipeline (Chapter 10), and how to run a quarter-long adoption plan.

**Summary.** The pipeline loop generalizes to every artifact class, including models and agents. Agents are untrusted code: least privilege, full logging, human gates on consequential verbs, evaluation as CI. The adoption plan sequences the whole book into twelve weeks of visible capabilities.

**Due.** Capstone Project (the full simulated adoption quarter) and your quarter-in-review presentation.

**Checkpoint.** All six scenarios run to green (or to justified blocks), evidence pack assembled, next-quarter investments named with owners.

# Master Glossary (Spot-Test Yourself)

**Gate** — a machine-evaluated condition between pipeline stages. **Stage** — a step that does work and produces an artifact or findings. **Digest** — a stable fingerprint of an artifact, enabling build-once promotion and rollback. **SBOM** — machine-readable inventory of an artifact's components (SPDX/CycloneDX). **Reachability** — whether the vulnerable code path is actually exercised by your application. **Burn rate** — how fast an error budget is being consumed relative to its window. **Error budget** — the failure allowance an SLO permits, spendable by agreement. **Expand–migrate–contract** — the reversible three-phase pattern for schema migrations. **Canary** — routing a small slice of traffic to a new version, gated on metrics. **Provenance** — the verifiable chain from signed commit to signed artifact. **Drift** — the gap between declared and actual infrastructure state. **Exception register** — the owned, expiring list of findings deliberately not fixed. **Blameless postmortem** — a review that fixes mechanisms, not people. **Prompt injection** — hostile instructions embedded in data an AI agent reads; defended structurally (capabilities, egress, human gates), not by string filtering. **Pitfall Trap Lab** — an exercise built around plausible code with a planted flaw.

# Action Plan Template (Complete in Week 6)

| Commitment | What | When | How you will know it worked |
| --- | --- | --- | --- |
| 1. Front door | Enable branch protection + secret scanning on our main repo | Within 2 weeks | Protection settings screenshot; first caught secret |
| 2. Measure | Instrument the four DORA metrics | Within 1 month | Baseline dashboard, honest and embarrassing |
| 3. Verdicts | SCA + SAST in report mode, then gate mode | Within one quarter | Block-rate arithmetic from Lab 1 applied |
| 4. Evidence | SBOM per release, archived | Within one quarter | Standing query answered a real advisory |
| 5. Rehearse | One game day: rollback with primary access revoked | Within one quarter | Drill report with restore timing |

# Where to Get Help

The portal's Library holds every book chapter and tutorial part with search; the Live Demo sandbox reproduces every lab result without installation; the Mastery Tracker timestamps your attempts so you can watch your own curve. Bring blockers to the Thursday lab sessions first — the troubleshooting matrix in the Trainer Guide exists because every symptom in it has already happened to a cohort before you.
