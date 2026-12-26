# Chapter 4 — The Software Supply Chain: Dependencies, SBOMs, and Secrets

:::frame
What — securing everything your software is made of: open-source dependencies (SCA), software bills of materials (SBOM), and the credentials developers leak (secret scanning). | Why — most of a modern application is code you did not write, and your own mistakes in handling credentials are the easiest attacks of all. | When — from the first `npm install` / `pip install` of any project; this stage is non-negotiable. | How — lockfiles, advisory feeds, SCA gates, SBOM generation, and scanners wired into every pull request.
:::

## 4.1 Your Software Is Mostly Other People's Software

Take a typical production TypeScript service and list what ships inside it: the framework, the HTTP client, the JSON schema validator, the test runner, the base container image, the TLS library inside the runtime — easily ninety-five percent of the executing code was written by strangers, for free, with no warranty. This is one of the great bargains in engineering history, but the bargain has terms: every one of those packages is also a potential attack surface, updated on someone else's schedule, with vulnerabilities you find out about when the maintainer (or an attacker) publishes them.

The industry's wake-up call had a name: SolarWinds. In 2020 attackers compromised the build system of a widely used infrastructure-management vendor and inserted a backdoor into a legitimate, signed product update; thousands of customers — including security-conscious enterprises — installed the trojanized update themselves through their normal update channels. The lesson was not "avoid third-party software," which is impossible, but that **trust must be earned continuously and verified mechanically**, from the code you import to the build that ships it. Public registry incidents since then — typosquatting packages, hijacked maintainer accounts, protestware and malicious updates — all press the same lesson: the supply chain is a first-class attack surface that needs first-class engineering.

## 4.2 SCA: Software Composition Analysis

Software Composition Analysis answers one question continuously: "of everything we import, what is known to be vulnerable, and what should we do about it?" An SCA tool reads your lockfile (the exact resolved dependency graph), matches each package against advisory databases such as the NVD and the GitHub Advisory Database, and produces findings with severity, exploitability signals, and fixed versions.

```text
# Example SCA finding, as a PR comment from the scan stage
[SCA] 1 direct, 1 transitive finding

Direct:  lodash@4.17.15
  GHSA-35jh-r3h4-6jhm  Prototype pollution in "zipObjectDeep"  CVSS 7.4 (HIGH)
  Fix: upgrade to 4.17.21 (no breaking API changes detected by api-diff)

Transitive: got@11.8.2 (via download-manager@2.1.0)
  GHSA-pfrx-2q88-qq97  Redirect flow can leak Authorization headers  CVSS 7.5 (HIGH)
  Fix: bump download-manager to >=2.2.1 which requires got@11.8.5
```

Reading findings well is a skill. Severity alone is not the decision; **reachability** is. A prototype-pollution flaw in a library you call with attacker-controlled input is urgent; the same flaw in a build-time tool that never touches untrusted input can wait for the scheduled upgrade. Mature pipelines enrich findings with reachability analysis (is the vulnerable function actually called?) before they page anyone. The gate policy from Chapter 1 applies: new criticals and exploitables block merge; everything else becomes an owned, dated ticket.

The single most effective habit, though, happens before scanning: **prefer few dependencies, kept current.** Every dependency you do not add can never be compromised. When you must add one, check its maintenance pulse — recent releases, multiple maintainers, published advisories handled promptly — the way you would check a subcontractor before signing. Renovate or Dependabot-style automation then keeps versions rolling so that upgrades stay small, frequent, and boring instead of piling up into a quarterly marathon.

## 4.3 SBOM: The Ingredients Label

A Software Bill of Materials is a machine-readable inventory of everything inside an artifact — package names, versions, licenses, hashes, and the dependency relationships between them. Two open formats dominate: SPDX and CycloneDX. The SBOM is the ingredients label of software: unglamorous, and exactly what you need at 2 a.m. when the next SolarWinds lands and someone asks, "are we affected?" — because with an SBOM the answer is a database query, not a three-day archaeology sprint.

```bash
# Generate an SBOM with the open-source Syft CLI, then query it
syft packages dir:. -o cyclonedx-json > sbom.cdx.json
jq -r '.components[] | select(.name=="lodash") | .version' sbom.cdx.json
# → 4.17.21  (one grep, thirty seconds, complete answer)
```

Regulators noticed. In the United States, the 2021 Executive Order on cybersecurity and the guidance that followed made SBOMs a procurement expectation for software sold to the federal government; the EU's Cyber Resilience Act carries the same direction of travel. Even where you are not compelled, the practice is cheap — one CI step per build — and it future-proofs you against the next industry-wide incident, which history suggests is a matter of when, not whether.

## 4.4 Secrets: The Leak You Can Prevent Today

Credentials in source code remain the most common self-inflicted wound in the industry, because the mistake is easy (a hardcoded key pasted under deadline), the push is irreversible (public histories and forks), and the exploit is instant (automated bots find new public keys within minutes). Merlion Pay's own near-miss — a staging PayNow API key committed for four hours — cost nothing because their scanner caught it in the PR and the key was revoked in the same hour, but the same mistake in a public repository routinely costs thousands of dollars in hijacked cloud compute.

The defense is layered, cheapest first:

- **Never write credentials in code.** Configuration comes from environment variables or a secrets manager; the twelve-factor app doctrine, now two decades old, still stands.
- **Scan every commit and every PR.** Tools like TruffleHog and detect-secrets diff against known provider formats and even verify whether a found key is still active (a "verified" finding is an emergency; an expired one is a hygiene ticket).
- **Scan history, not just snapshots** — Chapter 2's pitfall trap made the reason explicit.
- **Rotate fast when something leaks.** The scanner finding is not the incident; failing to revoke is the incident. A leaked-and-revoked-in-an-hour key is a one-line audit entry.

```yaml
# CI step: fail the build on any verified secret
- name: Secret scan
  run: |
    trufflehog git file://. --only-verified --fail --no-update
```

:::pitfall Pitfall Trap
The Safe-Looking Exception. A developer "obfuscates" a key by base64-encoding it or splitting it across two files, on the theory that the scanner's regex will not match. It will not — today — and the key still works tomorrow. Obfuscation is not protection; anything a program can reassemble, an attacker can reassemble. Fix: the only acceptable secret in a repository is a reference (a name the secrets manager resolves at runtime) plus, where platforms support it, a workload identity so there is no static key to leak at all.
:::

## 4.5 Analytical View: Risk Compounds Through the Graph

Why do supply-chain teams obsess over transitive dependencies? Because risk compounds multiplicatively through the graph. If your direct dependencies number twenty and each averages twenty transitive children, you have inherited a graph of hundreds of packages, any of which can ship an update that your lockfile pulls in the next time you `npm update`. This is the mechanism behind the most damaging class of registry incidents: not a malicious package you chose, but a malicious update to a package you merely inherited. The practical consequences follow directly: pin everything (lockfiles are not optional), update frequently in small steps (so a poisoned update enters a diff you actually read), and minimize direct dependencies (every direct dep is a subtree you are choosing to babysit).

## 4.6 What Good Looks Like

- Every project has a lockfile, committed; updates arrive as small automated PRs with advisory context.
- SCA runs on every PR and nightly; new criticals block merge; findings carry reachability context.
- An SBOM in CycloneDX or SPDX is produced per release and archived with the artifact.
- Secret scanning runs on every commit, every PR, and the full history; verified findings page a human.
- Direct dependencies are few, actively maintained, and reviewed like the hiring decisions they resemble.

:::concept Key Concept
Most of your binary is other people's code, so your security posture is partly chosen for you by your dependency graph — unless you manage it. SCA turns advisories into gated findings; an SBOM turns "are we affected?" into a query; secret scanning turns the most common self-inflicted breach into a one-hour hygiene event. Pin, minimize, update small, and scan everything, always.
:::
