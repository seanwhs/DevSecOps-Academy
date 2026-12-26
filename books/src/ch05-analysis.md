# Chapter 5 — Static and Dynamic Analysis: SAST, DAST, and Vulnerability Management

:::frame
What — finding flaws in your own code (SAST), in the running system (DAST), and turning thousands of raw findings into a short, honest list of real risks (vulnerability management). | Why — automated analysis is the only way to review every change, every day, with the same attention; humans alone cannot scale to a thousand commits a week. | When — SAST on every pull request; DAST against every deployable environment; vulnerability management as the standing rhythm that ties findings to fixes. | How — Semgrep and Bandit for code analysis, Nmap and Nikto for the running surface, and severity, reachability, and SLAs to keep the whole thing humanly manageable.
:::

## 5.1 Two Complementary Views of One System

Static Application Security Testing (SAST) reads your code without running it, hunting patterns that history has proven dangerous: SQL built by string concatenation, shell commands that interpolate user input, unsafe deserialization, hardcoded crypto. Dynamic Application Security Testing (DAST) runs the deployed application and probes it from outside, the way an attacker would: fingerprinting open ports (Nmap), checking for unpatched web-server issues and dangerous default paths (Nikto), fuzzing forms and endpoints. The two methods find different things — SAST excels at logic-flaw classes it can pattern-match and at pinpointing the exact line to fix; DAST excels at what only appears when everything is assembled: the forgotten admin endpoint, the TLS misconfiguration, the verbose error page that reveals a framework version.

```python
# Bandit finds this instantly; a code reviewer under deadline pressure may not.
@app.route("/invoice")
def invoice():
    inv_id = request.args.get("id")                # attacker-controlled string
    row = db.execute(
        f"SELECT * FROM invoices WHERE id = '{inv_id}'"
    ).fetchone()                                   # SQL injection via f-string
    return render_invoice(row)
```

```python
# Fixed: parameterized query; the driver handles quoting, not the developer
@app.route("/invoice")
def invoice():
    inv_id = request.args.get("id", "")
    row = db.execute(
        "SELECT * FROM invoices WHERE id = ?", (inv_id,)
    ).fetchone()
    return render_invoice(row)
```

The two snippets differ by one character's worth of intent, but the first is the most-exploited bug class in web history. This is exactly the kind of pattern SAST rules encode — and why the fix belongs in code review *and* in a rule that fires forever.

## 5.2 SAST in Practice: Semgrep and Friends

Modern SAST tools let you write rules in a readable, code-shaped syntax rather than abstract regex. A Semgrep rule that catches the injection pattern above reads like the code it hunts:

```yaml
# semgrep-rule: python.sql-injection.format-string
rules:
  - id: python.sql-injection.format-string
    languages: [python]
    severity: ERROR
    message: >
      SQL built with an f-string may interpolate untrusted input.
      Use parameterized queries (cursor.execute(sql, params)).
    patterns:
      - pattern: $DB.execute(f"...{$X}...")
    metadata:
      category: security
      owasp: "A03:2021 - Injection"
```

Deploying SAST is a change-management problem more than a technical one, and the rollout sequence matters. Start by running the scanner in **report mode** over the whole repository to establish a baseline count — then freeze it: new code may not add findings, and old findings are burned down on a schedule. Turn on the "block merge on ERROR" gate only after the noise level is survivable, or the first hundred false positives will teach the team to ignore the tool. Choose rules for your language and framework (Bandit and njsscan for Python, Semgrep across languages, gosec for Go, Brakeman for Ruby on Rails, SonarQube as a multi-language quality-and-security umbrella); write a few custom rules for your own dangerous patterns — that half-day investment routinely outperforms generic rules because it encodes what your codebase actually does.

## 5.3 DAST in Practice: Know Your Surface

DAST needs a target: a deployed environment that resembles production closely enough that its mistakes are production's mistakes. The classic first steps, per the CDP course modules this chapter's labs are modeled on:

```bash
# Map the attack surface: what is listening, what versions, what surprises
nmap -sV --top-ports 1000 staging.merlionpay.example
# Fingerprint the web tier and check for unpatched issues / risky defaults
nikto -h https://staging.merlionpay.example
```

Nmap's output tells you which ports are open and what software answers on them — every port you did not intend to run is a finding. Nikto interrogates the web server for outdated software, missing headers, and paths like `/admin` left with default credentials. Neither tool replaces a dedicated web-application scanner (Zed Attack Proxy is the open-source workhorse), but together they answer the question developers most often get wrong: *what does the outside world actually see?* Run DAST on schedule — nightly against staging is typical — because the environment drifts as teams deploy.

## 5.4 Vulnerability Management: From Findings to Fixes

SAST and DAST produce findings; vulnerability management produces fixes. Without that second half, every chapter before this one generates a growing pile of reports nobody reads. A workable program has four moving parts:

| Part | Practice | Common failure |
| --- | --- | --- |
| Intake | Every finding lands in the team tracker with owner + severity | Findings live only in a scanner dashboard |
| Triage | Confirm, deduplicate, and add reachability context | Report-only triage: "we passed it to the team" |
| Remediation SLA | Critical: 7 days. High: 30. Medium: 90. Low: next major release | SLAs exist but are never measured |
| Verification | The fix's PR re-runs the scanner; closure requires a green scan | "Marked resolved" without evidence |

The SLA numbers above are illustrative defaults; regulated environments usually tighten them to fit contractual or supervisory expectations. What is not negotiable is the measurement: if you do not know the median age of open high-severity findings, you do not have a vulnerability management program — you have a vulnerability reporting program. One more habit pays for itself every audit season: an **exception register**. Any finding you consciously decide not to fix (a vulnerable test-only dependency, a legacy component scheduled for deletion) gets an owner, an expiry date, and a justification reviewed quarterly. Exceptions without expiry dates are how "temporary" risk decisions become permanent ones.

:::pitfall Pitfall Trap
The Firewall of Silence. A team enables full SAST blocking on day one. The scanner flags 300 style-adjacent issues; under deadline, a developer adds a blanket `# nosemgrep` at the top of the file. The gate passes forever after and the file's real, later-introduced SQL injection sails through. Fix: staged rollout (report mode → new-findings gate → full gate), noise tuning before enforcement, and an automated audit that counts suppression comments per file per month — a rising count is a process alarm, not a developer failure.
:::

## 5.5 Analytical View: Precision, Recall, and the Economics of Noise

Detection tools trade precision against recall. Crank sensitivity up and you catch everything while drowning in false positives (low precision); relax it and the report is quiet but the real bugs slip (low recall). The economically optimal point depends on the cost ratio: for a payments service, a missed injection costs orders of magnitude more than an hour of triage, so you run hot and invest in triage tooling. For an internal prototype, the optimum flips. This is why "which SAST tool is best?" is the wrong question — the right question is "what false-positive rate can our triage process absorb, and what miss-rate can our business afford?" Tools chosen to answer the wrong question get switched every year; thresholds tuned to the right question get better every quarter.

## 5.6 What Good Looks Like

- Every PR runs SAST and posts only *new* findings in the diff, with fix suggestions.
- Nightly DAST maps staging's real surface; unexpected ports or services become findings.
- Every scanner finding has an owner, an age, and a SLA the team can state from memory.
- Suppressions are rare, audited, and reviewed; the baseline burn-down has a visible trend.
- Fixes are verified by re-scan, not by assertion.

:::concept Key Concept
SAST reads the code you wrote; DAST probes the system you run; vulnerability management converts both into owned, dated, verified fixes. Roll out scanners as advisors first and gates second, tune noise before you enforce, and measure the age of your findings — a scanner you cannot act on is a cost center, but a finding you can trace from detection to verified fix is audit-grade evidence of engineering maturity.
:::
