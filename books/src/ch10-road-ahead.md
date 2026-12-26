# Chapter 10 — The Road Ahead: MLOps, Agentic AI, and Your Next Quarter

:::frame
What — where delivery engineering is heading: machine-learning pipelines (MLOps/AIOps), AI-augmented tooling including agentic systems, and the governance questions they add. | Why — the pipeline discipline in this book is exactly what makes AI systems deployable and safe; AI is also reshaping the pipeline itself. | When — as AI features enter your product (this year, for most teams) and as AI enters your tooling (also this year). | How — extend the same gates to models and data, treat agents as untrusted code, and adopt AI tooling with the same review discipline you already practice.
:::

## 10.1 The Loop You Have Learned Is the General Case

Everything in this book reduced to one loop: define a verifiable desired state, let automation build and check toward it, gate on evidence, deploy progressively, monitor, and learn. That loop is not specific to web services — it is the general engineering pattern, and the newest domains adopt it almost verbatim. In machine learning systems, the artifact is a model and the source code is data plus training configuration; the stages are data validation, feature verification, training, evaluation against holdout sets, and model registry promotion. Continuous training replaces continuous integration, and the same trunk-based discipline applies to datasets: versioned, reviewable, and diffable. When a model misbehaves in production, the investigation looks exactly like Chapter 8's incident response, with one addition — monitoring for data drift, the statistical shift in inputs that silently degrades models that were never "broken" in the crash-and-burn sense.

The MLOps lesson worth internalizing early: most AI project failures are delivery failures. Models that work in notebooks die in production because no one owned the data pipeline, the monitoring, or the rollback — precisely the gaps this book's loop closes. If your team ships an AI feature in the next year, you will run the pipeline from Chapter 1 with new artifact types, not a new methodology.

## 10.2 AI in the Pipeline: Assistant, Not Autopilot

AI is also changing the pipeline itself, in three currents. **Code assistants** (LLM-based pair programmers) accelerate writing code, which makes the review and scanner stages *more* important, not less: generated code arrives fast and confident, and the classic vulnerability classes of Chapter 5 (injection patterns, hardcoded secrets, unsafe defaults) appear in generated code just as they appear in human code. Treat assistant output like a junior engineer's output — valuable, reviewed, and scanned. **AI-augmented security tooling** uses models to triage findings, suggest fixes, and summarize incident timelines; here the honest framing is precision-and-recall from Chapter 5 again — an AI triage layer is a detector with false positives, so keep the human accountable for gate decisions. **Agentic systems** — software where an AI model plans and executes multi-step tasks with tools — are the current frontier, and they change the threat model: an agent with credentials, network access, and goals becomes a new kind of insider, one whose "judgment" is a statistical process you do not fully control.

The engineering answer for agents is the same discipline applied throughout this book, intensified:

- **Least privilege per task.** An agent gets scoped, short-lived credentials for exactly the tools its task needs — the secrets-management practices of Chapter 4, applied to a non-human actor.
- **Every action is logged and reviewable.** Agent actions join the audit trail of Chapter 9: what was attempted, what was approved, what was executed, with the reasoning trace attached.
- **Human gates for consequential actions.** Deploying, deleting, paying, and emailing customers remain human-approved; automation proposes, humans dispose.
- **Containment.** Agents run in sandboxed environments with network egress controls, so a manipulated agent cannot pivot — the container discipline of Chapter 6 extended to a new tenant.
- **Evaluation as CI.** Agent behavior is tested with scenario suites before and after any model or prompt change, the way unit tests gate code.

## 10.3 The "NoOps" Temptation and Other Compressions

Periodically the industry predicts that some platform will make operations disappear — serverless made "no servers to manage" real without making operations disappear, because capacity, identity, data, and failure management simply moved up a level of abstraction. The same honesty applies to today's agentic AI predictions: the *manual* parts of operations (patching, scaling, certificate renewal) keep automating away, while the *judgment* parts (what to build, what risk to accept, when to roll back) become more valuable. The roles in this book's ecosystem converge rather than vanish: the engineer who can specify verifiable gates, read telemetry, and reason about failure is the person the platform is built for. That is also why this book spent its chapters on judgment-bearing fundamentals — the tools will keep changing; the loop will not.

## 10.4 Your Next Quarter: A Concrete Adoption Plan

Ambition without sequencing produces pilot purgatory. A quarter-long plan that has worked for teams starting from Chapter 0:

- **Weeks 1–2 — Map and measure.** Draw your pipeline map (Chapter 1 lab), instrument the four metrics, and adopt a baseline honest enough to be embarrassing.
- **Weeks 3–4 — Protect the front door.** Branch protection, PR discipline, secret scanning, and a locked-down main (Chapter 2). These are hours of work and remove the most common catastrophic class of mistake.
- **Weeks 5–8 — Automate the verdicts.** CI with a deterministic test pyramid; SCA with an SBOM; SAST in report mode then gate mode; begin the dependency-update flow (Chapters 3–5).
- **Weeks 9–10 — Make environments disposable.** Containerize the service with the Chapter 6 checklist; express one environment in Terraform; kill the snowflake.
- **Weeks 11–12 — Ship progressively and rehearse failure.** Canary deployments with automatic rollback, one migration through expand-migrate-contract, and a game day that exercises rollback with the primary engineer's access suspended (Chapters 7–8).
- **Standing — Govern as you go.** Risk register as a work queue, evidence archived per release, exceptions with expiry dates (Chapter 9). Add AI tooling under the same review gates (this chapter).

Each block produces a visible capability, not a pilot; each capability produces evidence, not a promise. The workbook's final project walks the full plan against the PipelineForge simulator you have met in the labs, so you can rehearse the entire quarter in an afternoon before committing a real team to it.

## 10.5 Where to Keep Learning

The free and open-source ecosystem you have practiced in this book is self-sustaining: the tool documentation (Semgrep, Trivy, Terraform, Prometheus, OpenTelemetry) is excellent; the curated resource collections such as the DevSecOps community roadmaps catalog tools and papers by lifecycle phase; academic venues publish the defect taxonomies and deployment research cited along the way; and the books listed in Appendix C give each chapter a deeper shelf. The community is the resource that compounds: user groups, conference talks, and open-source repositories let you watch practitioners argue through the same trade-offs you now recognize. You are, at this point, equipped to follow those arguments — and increasingly, to win them.

:::concept Key Concept
The pipeline loop — verifiable state, automated checks, evidence gates, progressive deployment, monitoring, learning — generalizes to every new artifact class, including models and agents. Adopt AI in the pipeline with the same review discipline you apply to code, and adopt the pipeline into AI features with the same loop you apply to services. Tools will change; the loop is the career.
:::
