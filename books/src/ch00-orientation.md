# Chapter 0 — Orientation: How Modern Software Ships (and How It Gets Hacked)

:::frame
What — DevOps and DevSecOps, explained without jargon or hype. | Why — every engineer now ships software to production, and every release is a security decision. | When — read this first: it is the vocabulary for everything that follows. | How — by walking one fictional release through its whole journey, twice: once as plain DevOps, once as DevSecOps.
:::

## 0.1 Two Teams, One Broken Release

Imagine a small Singapore fintech startup we will call Merlion Pay (a teaching fiction, not a real company). Merlion Pay has two teams. The developers write code for a payments app. The operations team runs the servers. For years the rhythm has been the same: developers finish a feature after weeks of work, hand it to operations in a zip file with a Word document of deployment instructions, and operations installs it during a Friday-evening maintenance window. Every release is a cliff edge. Everyone is nervous. When something breaks at 11 p.m., developers and operations spend the first hour arguing about whose fault it is before anyone looks at a log.

This way of working is not lazy or unusual; it is simply what most teams did for decades. Then two pressures made it untenable. First, customers stopped tolerating quarterly releases — competitors shipped weekly, sometimes daily. Second, the software stopped being just the code the team wrote: a single web service today pulls in hundreds of open-source packages, container images, and cloud services, each one a potential doorway for an attacker. Speed and safety pulled in opposite directions, and doing them separately broke both.

DevOps is the industry's answer to the first pressure. It collapses the wall between development and operations so that the same people who build a system also run it, and — critically — so that releases happen through an automated pipeline instead of a Friday ritual. DevSecOps extends the same idea to the security team: instead of a final security review two days before launch, security checks are built into every stage of the pipeline, from the first line of code to production monitoring. The "Sec" in the middle is not an extra team bolted on; it is a set of automated guardrails that make the fast path and the safe path the same path.

## 0.2 What DevSecOps Actually Changes

The clearest way to understand DevSecOps is to watch the same release happen twice. In the first telling, Merlion Pay ships "PayNow QR onboarding" the old way. A developer finds a convenient open-source library for generating QR codes and adds it without telling anyone. The library has a known vulnerability, but nobody checks. The zip file lands in operations three weeks later; a consultant scans the app before launch and finds the issue, but the launch date is contractual, so the team writes an exception memo and ships anyway. Six weeks later the vulnerability appears in an automated attacker scan, and Merlion Pay spends a weekend rotating credentials and explaining the incident to its banking partner.

In the second telling, the pipeline does the worrying. When the developer opens a pull request with the new library, an automated dependency scan posts a comment within four minutes: the library version pulls in a transitive package with a critical advisory, and here is the safe version. The developer bumps the version before the PR even gets reviewed. A secrets scanner catches a hard-coded API token in an early commit and the developer revokes it in the same hour. Deployment happens behind a feature flag to five percent of users; error rates stay flat; the flag is removed two days later and the whole feature becomes just another commit in the main branch. The vulnerability never existed in production because the pipeline caught it before the code ever merged.

The difference is not that the second team hired better people or worked longer hours. The difference is that **the second team moved its safety checks into the path the work was already travelling**. That single sentence is the whole discipline in miniature. Everything else in this book — every tool, metric, and lab — is an elaboration of it.

## 0.3 The Pipeline: Your New Mental Model

From this chapter onward, think of software delivery as an assembly line with stations:

| Station | Question it answers | Typical tooling |
| --- | --- | --- |
| Source control | Who changed what, who approved it? | Git, pull requests, protected branches |
| Build | Does the code compile into a runnable artifact? | Compilers, bundlers, container builds |
| Test | Does it behave correctly? | Unit, integration, end-to-end tests |
| Static analysis (SAST) | Are there flaws inside our own code? | Semgrep, Bandit, SonarQube |
| Dependency analysis (SCA) | Are there flaws inside someone else's code? | Dependency scanners, SBOM generators |
| Secret scanning | Did we leak a credential? | TruffleHog, detect-secrets |
| Dynamic analysis (DAST) | Does the running system resist attack? | Nmap, Nikto, Zed Attack Proxy |
| Delivery | Does it reach users safely and reversibly? | CI/CD runners, environments, feature flags |
| Operate & monitor | Is it healthy in the real world? | Logs, metrics, traces, alerts |

Two properties matter more than any particular tool. First, **every station is automated**: a human can approve a deployment, but no human should be hand-copying files or eyeballing for vulnerabilities. Second, **every station produces an artifact or a verdict** — a compiled image, a test report, a scan result — and failures stop the line with a clear message rather than a vague feeling that "security said no."

If you have never worked this way, the pipeline can feel bureaucratic. In practice it is the opposite: it is what lets a team of five deploy twenty times a day without a weekend of fear, because the boring checks happen identically every time, for free.

## 0.4 Shift Left, But Also Shift Right

You will hear the phrase "shift left" constantly. It comes from the timeline drawings where design sits on the left and production sits on the right: shifting left means finding problems as early as possible — ideally while the code is still a pull request, because at that point the person who wrote it still has the whole context in their head and a fix costs minutes instead of days.

What the slogan leaves out is that some problems can only be found at the right. A misconfigured load balancer, a certificate that expires on a public holiday, an attacker probing your API from thirty countries — these live in operations. So mature teams shift left **and** right: automated checks move earlier into design and code review, while observability, incident response, and even chaos experiments push detection and recovery deeper into production. A useful rule of thumb: a bug found in design costs a conversation; in production it costs an incident review. Both ends of the timeline deserve engineering.

## 0.5 Culture Before Tooling

Every experienced practitioner eventually says the same thing: DevSecOps is a culture change that happens to use tools. The tools in this book are all free and open-source, and installing them takes an afternoon; the habits take a quarter. Three habits carry most of the weight:

- **Small, reversible changes.** A pull request with ten lines is reviewed carefully; a pull request with three thousand lines is approved with a sigh. Small changes are also easy to roll back, which turns production mistakes from catastrophes into footnotes.
- **Blameless learning.** When the pipeline catches a leaked secret, the goal is to fix why it was possible, not to find someone to punish. Teams that punish hide mistakes; hidden mistakes become breaches.
- **Everyone owns security.** If security is one specialist's job, it scales at one specialist's rate. If every developer treats an advisory alert as their problem, it scales at the team's rate.

This book is written for working engineers — developers, operations folks, QA, and technical leaders — who are moving to this model, especially in regulated environments like banking, healthcare, and government, where an audit trail is as important as a fast release. No prior security background is assumed. Every jargon word is defined the first time it appears, and every chapter follows the same four-question frame you saw at the top of this one: what it is, why it matters, when you need it, and how to actually do it.

## 0.6 How to Read This Book

Each chapter is layered so you can choose your depth deliberately:

- **Applied (default).** The main body: concepts explained plainly, commands you can run, code you can read top to bottom. If you only read this layer, you can do the job.
- **Analytical.** "Why it works" passages for readers who want the reasoning — threat models, trade-off analysis, and the arithmetic behind thresholds and budgets.
- **Deep-Dive.** Formal treatment: formal definitions, research-grade references, and edge cases that bite at scale. Skip freely on a first pass.

The companion workbook contains a hands-on lab for every chapter, including at least one **Pitfall Trap Lab** per major phase — labs where you are handed code that looks fine and must find the planted flaw before a simulated pipeline rejects it. The learning portal (the `website/` folder of this repository) hosts the same labs with automatic checking, a 3D pipeline game, and a mastery tracker that records your progress. Nothing in the ecosystem requires paid software; every tool, font, and runtime is free and open-source.

One honesty note before Chapter 1: all companies, numbers, and incidents in this book that are not attributed to public sources are illustrative teaching fictions, clearly marked where they appear as sample data. Merlion Pay is not real; its failures are.

:::concept Key Concept
DevSecOps = DevOps + automated security woven into every pipeline station. The test of success is not "we bought tools" but "the fast path and the safe path are the same path." If developers route around the pipeline to ship faster, the design has failed, no matter how good the scanners are.
:::
