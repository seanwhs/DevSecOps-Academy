# Appendix A — Glossary

**Agent (agentic AI)** — software in which an AI model plans and executes multi-step tasks using tools, credentials, and goals. Treated in this book as untrusted code: least privilege, full logging, human gates.

**Blameless postmortem** — an incident review focused on how the *system* allowed a failure, deliberately excluding blame, so that the true causes surface.

**Blue-green deployment** — running two identical stacks and switching traffic between them atomically, giving instant rollback.

**Canary deployment** — routing a small slice of real traffic to a new version and gating the rest of the rollout on its metrics.

**Change failure rate** — the share of deployments that cause incidents or require rollback; one of the four delivery metrics.

**Compliance-as-code** — expressing audit/security controls as machine-executable policy checks whose results are the audit evidence.

**Continuous delivery (CD)** — every passing change is automatically packaged and proven deployable; continuous deployment removes the final manual approval.

**Continuous integration (CI)** — merging work into main at least daily, with automated build and test verifying every change.

**DAST** — Dynamic Application Security Testing: probing a running system from outside (Nmap, Nikto, ZAP).

**DevOps** — the discipline that unifies development and operations around automated pipelines, small reversible changes, and shared ownership of production.

**DevSecOps** — DevOps with security woven into every pipeline stage as automated, machine-evaluated gates.

**DORA metrics** — deployment frequency, lead time for changes, change failure rate, and time to restore; the standard delivery-measurement quartet.

**Error budget** — the permitted failure allowance under an SLO; spendable on risk, and when exhausted, reliability work takes priority.

**Expand-migrate-contract** — the reversible pattern for database schema changes: add both representations, migrate usage, then remove the old one.

**Feature flag** — a runtime switch separating shipping code from releasing features; also the mechanism enabling trunk-based development.

**GitOps/IaC** — managing infrastructure through declarative definition files (Terraform, Ansible) reviewed and applied like code, with drift monitored.

**Lead time for changes** — time from commit to running in production; the queueing-sensitive delivery metric.

**Least privilege** — every actor (human, service, or agent) gets the minimum access its task needs, for the minimum time.

**Pitfall Trap Lab** — a workbook exercise built around plausible code with a planted flaw, teaching detection before enforcement does.

**Provenance** — the verifiable chain from source commit to signed build artifact; the foundation of rollback and audit.

**Reachability** — whether a vulnerable function is actually called by your code paths; the analysis that turns severity noise into prioritized fixes.

**Rollback** — the rehearsed, automated restoration of the previous known-good state; a first-class feature, not an apology.

**SAST** — Static Application Security Testing: pattern and dataflow analysis of source code (Semgrep, Bandit).

**SBOM** — Software Bill of Materials: a machine-readable inventory (SPDX, CycloneDX) of every component inside an artifact.

**SCA** — Software Composition Analysis: matching your dependency graph against advisory databases.

**Secret scanning** — automated detection of credentials in code, diffs, and history; verified findings are emergencies, and rotation is the fix.

**Shift left / shift right** — moving checks earlier (design, PR) and deeper (production observability, chaos experiments) along the delivery timeline.

**SLO / SLI** — Service Level Objective and Indicator: a user-facing target (99.9% of requests succeed) and its measurement.

**Supply chain security** — protecting everything software is made of: dependencies, build systems, registries, and update channels (see the SolarWinds lesson, Chapter 4).

**Terraform plan** — the preview of infrastructure changes that makes IaC reviewable before anything is destroyed.

**Three signals** — logs, metrics, and traces: the complementary telemetry every service needs.

**Trunk-based development** — everyone merges small changes into one main branch daily; flags, not branches, hold back unfinished work.

**Vulnerability management** — the standing process converting scanner findings into owned, dated, verified fixes with SLAs.

**WebGL fallback** — the portal's non-crashing user interface shown when 3D hardware support is unavailable; an example of graceful degradation.

# Appendix B — PipelineForge Quick Reference

PipelineForge is the open-source pipeline simulator used throughout the workbook (source in `app/`, browser sandbox on the learning portal). It models a delivery pipeline as typed stages with findings, gates, and deterministic seeded randomness, so labs are reproducible.

```bash
# CLI
npx pipelineforge run --scenario supply-chain --seed 42 --policy strict
npx pipelineforge scenarios            # list bundled scenarios
npx pipelineforge explain gate:sca     # why a gate failed

# Library (TypeScript)
import { runPipeline } from "pipelineforge";
const result = runPipeline({ scenario: "supply-chain", seed: 42,
  policy: { sca: { block: ["critical", "high"] } } });
result.verdict;      // "blocked" | "passed"
result.findings;     // typed findings with severity + reachability
```

| Scenario | Teaches | Chapter |
| --- | --- | --- |
| first-pipeline | stages, gates, artifacts | 1 |
| flaky-tests | determinism, quarantine | 3 |
| supply-chain | SCA, SBOM, secrets | 4 |
| scanner-noise | precision/recall, suppression audit | 5 |
| snowflake-env | IaC drift, rebuild discipline | 6 |
| undead-rollback | canary gates, rehearsed rollback | 7 |
| blind-ops | telemetry, SLO burn | 8 |
| audit-week | evidence generation | 9 |

# Appendix C — Further Reading and External Resources

The following free and open resources extend each chapter. Book titles are listed as pointers for further exploration.

**Books for the shelf.** *Learning DevSecOps: A Practical Guide to Processes and Tools*; *Mastering DevSecOps*; *DevSecOps Adventures*; *DevOps Security and Automation*; *Strategic DevOps*; *DevOps for Software Engineers*; *The Cloud DevOps Engineer's Guide*; *DevOps Automation Cookbook*; *DevOps Tools from Practitioner's Viewpoint*; *DevOps for Data Science*; *NoOps: How AI Agents Are Reinventing DevOps*.

**Communities and roadmaps.** The community-maintained DevSecOps roadmap repository (hahwul/DevSecOps) catalogs tools and resources by lifecycle phase — design, develop, build, test, deploy, operate — and is an excellent map of the tooling landscape this book's chapters walk through. The parallel "DevOps Practice Courses" collections index free hands-on courses for Docker, Kubernetes, Jenkins, Terraform, and GitHub Actions.

**Course structures to study.** University course repositories for DevOps (for example the KTH Royal Institute of Technology DD2482 course) publish their weekly topic flow, task catalogs, and grading rubrics openly, and are useful when designing internal enablement programs.

**Primary sources behind key chapters.** *Accelerate* (Forsgren, Humble, Kim) for the delivery metrics research program; the SolarWinds incident reporting (NPR's "The Untold Story of the SolarWinds Hack", 2021) for the supply-chain wake-up; the "Gang of Eight" IaC defect taxonomy (Parnin et al.) for Chapter 6; the continuous-deployment adages literature for Chapter 7; and the Netflix Chaos Monkey lineage for Chapter 8.

**Tool documentation to live in.** Semgrep rule writing; Trivy and Syft for image scanning and SBOMs; Terraform and Checkov for IaC and policy; Prometheus, OpenTelemetry, and Grafana for the three signals; Open Policy Agent for compliance-as-code; TruffleHog and detect-secrets for secret scanning; and the Zed Attack Proxy project for web application testing.
