# Architecture Worksheets

These four worksheets produce workplace artifacts. Each has a blank form, instructions, and a fully worked example. Photocopy the blank forms (or duplicate the files from the portal's print-styled worksheet page) for reuse.

## Worksheet A — Pipeline Map

**Form.** For each row, fill one stage or wait of your real process.

| # | Stage or wait | Who/tool | Artifact produced | Wait time (est.) | Rework rate | Automatable? |
| --- | --- | --- | --- | --- | --- | --- |
| 1 |  |  |  |  |  |  |
| 2 |  |  |  |  |  |  |
| 3 |  |  |  |  |  |  |
| 4 |  |  |  |  |  |  |
| 5 |  |  |  |  |  |  |
| 6 |  |  |  |  |  |  |
| 7 |  |  |  |  |  |  |
| 8 |  |  |  |  |  |  |

**Instructions.** Mark waits red and automated stages green when you transfer this to a drawing. Compute wait share = total wait time ÷ total elapsed time. The two waits with the largest (wait time × rework rate) product are your first investments.

**Worked example (Merlion Pay billing service, before intervention).**

| # | Stage or wait | Who/tool | Artifact | Wait | Rework | Automatable? |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Code review | Senior engineer only | Approval comment | 9 days | 20% | Partially (rotation + size cap) |
| 2 | Smoke test | CI, single test | Green check | 11 min | 5% | Already automated |
| 3 | Release train | Quarterly batch | Release branch | 11 days | 30% | Yes (trunk + flags) |
| 4 | Manual QA | 2 testers, shared staging | Test report | 8 days | 40% | Yes (ephemeral envs) |
| 5 | CAB review | Fortnightly committee | Minutes | 3–10 days | 10% | Yes (pipeline gates) |
| 6 | Deployment | Ops, Friday window | Zip install | 1 evening | 25% | Yes (canary pipeline) |

Wait share: 31 of 34 days ≈ 91 percent. First investments: review rotation (row 1) and disposable staging (row 4).

## Worksheet B — Gate Design

**Form.** One row per candidate gate.

| Gate | Condition (machine-evaluable) | Blocking or advisory | Threshold rationale | Override path | Evidence artifact |
| --- | --- | --- | --- | --- | --- |
|  |  |  |  |  |  |

**Instructions.** A gate may be written only if a machine can evaluate the condition. Blocking gates need a threshold rationale grounded in measurement (run report mode first — see Lab 1) and an override path that is rare, expensive, and loud: second-role approval, mandatory expiry, audit-log entry reviewed in retrospectives.

**Worked example.**

| Gate | Condition | Mode | Threshold rationale | Override | Evidence |
| --- | --- | --- | --- | --- | --- |
| SAST | New ERROR findings in diff | Blocking | 50% block rate at fix-time 22 min (measured, Chapter 1 worked example) | Security champion + 30-day expiry | Scan result linked to PR |
| SCA | New critical/high with reachable fix | Blocking | Zero tolerated exploitables on payment paths | CTO + 7-day expiry | Advisory + reachability report |
| Secrets | Any verified secret | Blocking | Verified = live credential = emergency | None — rotate first | Scanner finding + rotation ticket |
| Coverage | Delta ≥ 0 on changed lines | Advisory | Ratchet, not absolute target | None needed | Coverage report |
| Image scan | Critical OS CVE in final image | Blocking | Registry gate before tag | Platform team + 7-day expiry | Trivy report per build |

## Worksheet C — Migration Sequencing (Expand–Migrate–Contract)

**Form.** One row per phase of a risky schema or interface migration.

| Phase | Change | Deployed code behavior | Readiness measurement | Rollback story |
| --- | --- | --- | --- | --- |
| Expand |  |  |  |  |
| Backfill |  |  |  |  |
| Migrate reads |  |  |  |  |
| Contract |  |  |  |  |

**Instructions.** Every phase must be deployable alone and reversible on its own. The readiness measurement is automated and daily. The contract phase is the only irreversible beat — schedule it weeks after the new world is proven, with a backup snapshot.

**Worked example (invoice customer_name → customers.customer_id, from Chapter 7's worked example).**

| Phase | Change | Behavior | Measurement | Rollback |
| --- | --- | --- | --- | --- |
| Expand | Add nullable customer_id + index | Write both fields, read name | ≥99% of new writes have id | Revert deploy (no-op on schema) |
| Backfill | Batched, resumable backfill job | Unchanged | Rows/hour + daily mismatch report | Re-run job (idempotent) |
| Migrate reads | Join to customers | Read id-joined data | Integrity check: null ids = 0 | Revert deploy (name still written) |
| Contract | NOT NULL + drop name | New world only | Full cycle of clean checks | Restore snapshot (why it is last) |

## Worksheet D — Engineer-Grade Risk Register

**Form.** One entry per risk (YAML shape from Chapter 9).

```yaml
risk_id: R-____
asset:
threat:
existing_controls: []
gap:
impact_if_realized:
action:
owner:            # a named engineer, never a committee
due:
status:           # in_progress | accepted (with expiry) | closed
```

**Worked example.**

```yaml
risk_id: R-0142
asset: merchant-onboarding-api
threat: "Credential stuffing against onboarding endpoint"
existing_controls: [rate_limiting, waf]
gap: "No MFA step for merchant accounts created via partner referrals"
impact_if_realized: "Account takeover -> fraudulent merchant registration"
action: "Add mandatory step-up MFA for referral accounts"
owner: a.tan@merlionpay.example
due: 2026-02-27
status: in_progress
```

**Instructions.** The register is a work queue, not a filing cabinet: every entry has an owner and a date, accepted risks carry expiry dates reviewed quarterly, and the export is an audit artifact (Lab 10).

# Debugging Challenges

These five challenges give you a symptom and a codebase excerpt; the full diagnosis is in the Answer Keys. They are calibrated to the failure patterns each chapter teaches.

**Challenge 1 (Chapter 2).** Symptom: a change reached production that was never reviewed. The platform shows an approval, but the approval predates three of the five commits in the merged pull request. Question: which protection setting was missing, and what complementary human habit makes it painless?

**Challenge 2 (Chapter 3).** Symptom: CI is red roughly one run in five; the team's median time-to-green is 40 minutes because everyone clicks retry. The failing test asserts a scheduled job fired "today." Question: classify the flakiness and give the fix pattern.

**Challenge 3 (Chapter 4).** Symptom: after an advisory fire-drill, two services were found still vulnerable although the fix memo said all were patched. Their branches predated the freeze. Question: what structural practice would have made the freeze unnecessary, and how would the standing query have found the two services in minutes?

**Challenge 4 (Chapter 6).** Symptom: the next `terraform apply` reverts a security-group change an engineer hot-patched during last week's incident. Production breaks in the same way the incident did. Question: name the mechanism (drift), and give the three defenses in order of cost.

**Challenge 5 (Chapter 8).** Symptom: an outage lasted three hours; the runbook's step three required access to a machine whose SSH key belonged to a departed employee, and the status page stayed green throughout. Question: list the three systemic defects and the checklist item that fixes each.

# Rubric Standards (All Labs)

| Band | Meaning |
| --- | --- |
| Exemplary (9–10) | All rubric points earned; evidence captured for every step; explanations in your own words with correct mechanisms |
| Proficient (7–8) | Core objective met; one or two evidence items missing; mechanisms mostly correct |
| Developing (5–6) | Lab completed with help; fixes work but reasoning is shaky; re-read the linked chapter sections |
| Incomplete (<5) | Objective not yet met; revisit prerequisites and re-run the lab |

Honesty rule for self-assessment: a checkpoint answer copied from the key without being able to re-derive it counts as unanswered. The portal's mastery tracker timestamps your attempts precisely so you can see your own curve.

# Answer Keys

## Lab 0 — Key

(a) A stage is where automated or human work happens; a gate is the machine-evaluated condition between stages that decides whether work continues. (b) Little's Law: lead time W = L/λ — queue depth between stages dominates, so a fast stage preceded by a long wait contributes nothing to speed. (c) Speed and stability must move together (frequency or lead time paired with failure rate or restore time); improving one while wrecking the other is not improvement.

Worked example map (for solo learners): the Merlion Pay table in Worksheet A above is the expected shape — five waits dominating, two automatable first investments.

## Lab 1 — Key

(a) The failing stage printed the failing condition, the offending artifact, and the exact threshold — the three things a human needs to act. (b) Seeded randomness makes findings reproducible: the same seed reproduces the same scenario, which is what lets a lab be gradeable and a bug be debugged. (c) The digest identifies the immutable artifact; downstream stages promote the digest, never rebuild it — rollback is "move the previous digest back."

## Lab 2 — Key

(a) `dismiss_stale_reviews` closes the hole where new commits ride into an approved PR; without it, the reviewed code and the merged code diverge. The painless complement is the nudge rule: announce every post-approval commit with a one-line summary, so dismissal never surprises the reviewer. (b) Linear history gives bisect real, buildable states at every commit. (c) Acceptable answers center on required checks or stale-review dismissal with a reasoned argument; the point is that you can defend one setting's primacy.

## Lab 3 — Key

(a) A retry teaches the team that red is meaningless; quarantine keeps the signal honest while removing the hostage situation. (b) Class fixes retire whole categories of future flakiness: per-test rollback, injected clocks, and ephemeral ports each prevent recurrence, not just occurrence. (c) Flaky count trending to zero plus retry-clicks per week at zero — the second metric captures the cultural story.

## Lab 4 — Key

(a) Including the flag name decorrelates users across flags; without it, the same users land in the same bucket for every rollout, making rollouts secretly correlated. (b) The kill switch short-circuits before any computation that could fail, so a corrupt rollout or missing config cannot prevent disabling — the flag can always be turned off. (c) Because dead flags are untested code paths: removal deletes the switch, both branches, and the config, and a CI check greps for the name so "temporary" flags cannot become permanent by accident.

## Lab 5 — Key

(a) Deletion hides the secret from the current tree but preserves it in history and any clone; only rotation makes the leaked credential worthless. (b) Reachability separates "vulnerable function is called with attacker-controlled input" (urgent) from "vulnerable code is present but unreachable" (ticket) — the same severity becomes a different priority. (c) The SBOM archive per release makes "are we affected?" a standing query over known artifacts; ad-hoc generation answers about today's tree, not about what shipped.

The four planted secrets: the `.env` file's live-looking AWS key format (rotate; the file should never exist), the hardcoded database URL in `config.ts` (move to environment injection), the base64 "obfuscated" token in `utils.ts` (obfuscation is not protection — rotate, and treat reassembly-able secrets as plaintext), and the history-only commit containing the staging API key (rotate immediately; then decide with policy whether history rewrite is warranted, noting clones may retain it).

The standing query (expected shape): `syft packages dir:. -o cyclonedx-json | jq '.components[] | select(.name=="<library>") | .version'` run against every archived release SBOM — one command, complete answer.

## Lab 6 — Key

The four planted flaws: (1) account enumeration — the endpoint returns 404 for unknown emails; fix with uniform 200 responses and identical timing. (2) `Math.random()` token — not cryptographically secure; fix with `crypto.randomBytes(32)` (or web-crypto equivalent) plus expiry and single-use semantics. (3) Host-header injection — the reset URL interpolates `req.headers.host`; fix with a server-side origin allowlist; the attack sends a crafted Host so the victim's reset link points at the attacker's site. (4) No rate limiting on the reset flow — enables email bombing and token brute force; fix with the standard limiter middleware.

Simulator findings classification and the two tuning changes: the rule-tuning answers match Chapter 5's worked example — convert recurring framework false positives into rule exclusions (tuning, not suppression), and scope test-only paths out of security rules; the noise drops without losing any true positive.

## Lab 7 — Key

The three dangerous lines: (1) the unpinned AMI data source floats to a new image, making the second instance's update a *replacement* — pin by ID and schedule deliberately; (2) port 5432 open to `0.0.0.0/0` — a database port opened to the internet; fix with an explicit CIDR allowlist variable and a Checkov policy that fails any plan with public database CIDRs; (3) the owner-tag removal — cosmetic, but it belongs in its own PR so every plan line maps to declared intent. (a) In-place updates change running resources; replacements destroy and recreate them — the replacement's risk is the outage window. (b) Expected = justified by the PR title or by a comment in the PR. (c) In the policy-as-code layer (Checkov/OPA in CI), so it evaluates every plan before any apply, everywhere, forever.

## Lab 8 — Key

(a) Double-charging is success-shaped: the batch completes, error rate stays flat, latency is normal — only the *money movement* is wrong, so only a business-metric gate (net settlement delta) can see it. (b) The default failure response must be the safe response; a 2 a.m. failed canary cannot wait for a human, so rollback is automatic and humans are notified, not consulted. (c) Detection power scales with √(f·N·r) — low-traffic services need larger canary fractions or longer windows to detect anything; a 0.1% canary on a quiet service is blind, not safe.

Step 5 arithmetic (with stated assumptions): 500,000 daily events ≈ 347 per minute; 1% canary for 10 minutes ≈ 35 events. Detecting a defect touching, say, 5% of events gives ~1.7 expected hits — marginal power; a 5% canary (≈175 events) or a 30–60 minute window is the safer choice. Any self-consistent arithmetic with stated assumptions earns the point.

## Lab 9 — Key

1. Budget: 0.1% × 28 days = 40.3 minutes of full failure. 14.4× burn for one hour consumes ~3.6% of the budget — two such pages exhaust 7%+; the 2%-per-page line justifies the multiplier pair. 2. The alert definition matches Section 8.8's shape: (burn > 14.4× over 5m AND over 1h) OR (burn > 3× over 6h AND over 1d), with the paragraph text. 3. Page: error rate 5× burn (budget-eating, user pain now). Ticket: CPU 85% (no budget burn), certificate in 20 days (automate renewal; alert at 30 days is a ticket to the automation backlog — it pages only if unowned inside 7 days), p99 below SLO (ticket). 4. Tabletop beats: declare (IC named, channel timestamped), stabilize (rollback — fastest safe path, not diagnosis), communicate (15-minute cadence), preserve (dashboard snapshots), learn (review within days). 5. The postmortem asks how the system allowed the failure — five-whys on mechanisms; action items have owners and dates or they do not exist.

## Lab 10 — Key

(a) Evidence is tamper-evident when hashed at generation time with the hash recorded in an append-only chain (and signed for high-stakes artifacts). (b) An orphan control maps to no clause: it consumes maintenance and triage without serving a claim — retire it or write the clause it actually serves. (c) An accepted risk without expiry is a decision made once, silently, forever; the expiry forces a conscious renewal or a fix.

## Debugging Challenges — Key

1. Missing `dismiss_stale_reviews` (stale approvals counted); complementary habit: announce post-approval commits with a one-line summary so re-review is cheap. 2. Time-dependent flakiness (midnight-crossing, same-day assertion); fix: inject a clock and test the job against a fixed instant — plus quarantine so the signal stays honest meanwhile. 3. Episodic campaigns fail; the structural practice is continuous dependency updates with advisory context, and the standing SBOM query would have identified the two stale services in minutes instead of a memo-driven hunt. 4. Mechanism: drift — actual state mutated outside the loop, so reconciliation "corrects" it. Defenses in cost order: console changes disabled for routine work; nightly plan alerts on drift; mandated follow-up PR back-porting emergency changes. 5. Defects: knowledge concentration (fix: rotation + revocation drills), unrehearsed recovery (fix: scheduled game days with access revoked), unmonitored meta-layer (fix: certificates/DNS/status-page in the alert set). Each maps to the case-study checklist in Chapter 8.

## Capstone — Expected Shape

The final review document should show: baseline metrics from seeded runs (deterministic given seeds), at least two gates added with thresholds justified by measured block rates, one incident caught by a gate with the gate's report as evidence, the evidence pack with hashes, and next-quarter investments with named owners. The simulator is deterministic by seed, so graders (and you) can reproduce every claim — which is, fittingly, the whole lesson of the book.
