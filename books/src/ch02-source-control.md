# Chapter 2 — Source Control and Branching Discipline

:::frame
What — Git as the front door of the pipeline: branch strategy, pull requests, protected main, and commit hygiene that security tooling can actually use. | Why — every scan, build, and deployment keys off the repository; a messy repo makes every downstream stage noisier and weaker. | When — from your very first commit; nothing downstream fixes a broken front door. | How — trunk-based development with short-lived branches, mandatory review, signed and verified commits, and an immutable audit trail.
:::

## 2.1 The Repository Is the Contract

Everything in the rest of this book assumes one thing: the repository is the single source of truth for what your software is. The pipeline builds from it; scanners diff against it; auditors read its history; incident responders answer the question "exactly what code was running?" by pointing at a commit hash. When that question cannot be answered precisely, everything after it — rollback, forensics, compliance evidence — becomes guesswork.

This is why branching discipline matters more than any individual Git trick. A branch strategy is really an agreement about how changes flow into production. The two dominant camps are long-lived branches with release trees (GitFlow-style, built for an era of quarterly releases) and **trunk-based development**, where everyone merges small changes into a single main branch daily and the pipeline's feature flags, not branches, hold back unfinished work. For a DevSecOps pipeline, trunk-based development wins decisively, for a reason that is easy to state: **the smaller the change, the smaller the blast radius of every check.** A thirty-line pull request gets a genuine human review, a meaningful scanner diff, and a rollback that is one `git revert` away. A three-thousand-line integration branch gets a weary "LGTM," a scanner report nobody reads, and a rollback nobody can execute.

Merlion Pay learned this in its "Big Bang Quarter," when three teams developed in parallel branches for six weeks before merging. The integration pull request took eleven days to stabilize, the scanners produced four hundred findings (mostly the same finding, restated by three teams), and the release note read "everything changed." After that quarter they moved to trunk-based development with feature flags, and their change failure rate fell from roughly one in four releases to under one in ten — sample numbers from our teaching fiction, but the pattern is one of the most replicated results in delivery research.

## 2.2 Pull Requests: The Review Gate Done Properly

A pull request (PR) is where human judgment and automated checking meet, and a few rules make the meeting productive:

- **One logical change per PR.** If the description needs the word "also" twice, split it.
- **Review in minutes, not days.** Chapter 1's queueing logic applies: a PR waiting for review is the largest hidden cost in most teams. Adopt an explicit service-level target — for example, first review within one working hour — and make keeping it a shared duty, not a favor.
- **Automate the tedious checks into the PR itself.** A bot comment showing the SAST diff, the dependency change with its advisories, and the test coverage delta turns review from archaeology into reading a summary.
- **Require at least one substantive review** for changes that can affect production. Two reviews for changes touching authentication, payments, or anything handling personal data is a common regulated-industry pattern — it is a policy choice, not a law of nature, but it should be written down as one.

The review conversation is also a security education channel. When a reviewer asks "is this string interpolated into a shell command?" and links the relevant rule, the author learns the pattern once, and the SAST rule gets a chance to catch it forever after. Reviews teach; scanners remember; the two together are far stronger than either alone.

## 2.3 Protecting Main

The main branch needs guardrails, because it is the branch that production is built from. In your hosting platform's settings (GitHub, GitLab, and friends all call this branch protection):

```yaml
# Example: branch protection as configuration (GitHub API shape, abbreviated)
branch: main
required_checks:            # CI must pass these before merge
  - build
  - unit-tests
  - integration-tests
  - sast
  - sca
  - secret-scan
require_pull_request: true  # no direct pushes
min_reviews: 1
dismiss_stale_reviews: true # new commits invalidate old approvals
linear_history: true        # no merge commits; rebase or squash
signed_commits: required    # provenance from Chapter 1
```

Three of these deserve explanation. `dismiss_stale_reviews` closes a classic hole: without it, a developer can sneak new commits into an already-approved PR, and the approval still counts even though the reviewed code and the merged code have diverged. `linear_history` (rebase-or-squash) is a strong opinion, but it makes `git bisect` — the tool that walks commit history to find which commit introduced a bug — actually usable, because every commit is a real, complete, buildable state. `signed_commits` is the first step of the provenance story: a signed commit proves the person who claims to have written it did, which becomes audit evidence in regulated environments.

## 2.4 Commit and History Hygiene That Tooling Can Use

Scanners are literal-minded, and history hygiene determines how well they work:

```bash
# Write commits a scanner and a future auditor can read
git commit -m "payments: add PayNow QR onboarding endpoint

Adds POST /v2/onboard/qr generating a merchant QR code.
Auth: scoped token via middleware (SESPAY-482).
Security note: input validated with zod schema qrInputSchema;
no raw input reaches string interpolation."

# Trace any production artifact back to its source
git log --oneline --graph --decorate
git blame -L 120,135 src/onboard/qr.ts
git bisect start HEAD v2.3.0   # walk history to the offending commit
```

The message format above — subject line, blank line, body explaining what and why, ticket reference, and a security note — is not ceremony. When an incident responder later asks "when did this endpoint appear?", the answer is one `git log --grep` away. Notice what the security note does: it records *why* the code is safe, which lets a reviewer in two years distinguish deliberate choices from accidents.

:::pitfall Pitfall Trap
The Secret That Never Left. A developer commits an API key, realizes it, deletes the file, and commits the deletion. The secret is now invisible in the current tree but preserved forever in history — and every secret scanner worth deploying scans history, not snapshots. Fix: rotate the credential immediately (rotation, not deletion, is the real fix), then use history-rewriting tools (`git filter-repo`) if policy demands it, and understand that any clone made before the rewrite may retain the secret. The workbook lab for this chapter plants exactly this trap.
:::

## 2.5 Analytical View: Why Review Economics Change With Size

A review is a bounded-attention task: the reviewer can hold roughly a few hundred lines of diff in working memory. Empirically, defect-detection rates in review drop steeply once a diff passes a few hundred lines — the reviewer starts skimming. Combine that with the queueing result from Chapter 1 (small PRs clear review queues faster) and the trunk-based conclusion follows almost arithmetically: throughput *and* quality both improve as PRs shrink, as long as feature flags let incomplete work hide safely. The flag itself becomes a reviewed, tested piece of code — which is why Chapter 3 treats feature flags as a first-class pipeline citizen rather than a trick.

## 2.6 What Good Looks Like

By the end of a healthy source-control migration you should be able to answer "yes" to all of these, and the workbook worksheet has a checklist version:

- Every production change is traceable to a reviewed, signed pull request.
- Main is protected: no direct pushes, required checks, stale-review dismissal.
- PRs are small enough that reviewers give substantive comments, not rubber stamps.
- Scanners post their results on the PR itself, in language the author can act on.
- Any running artifact can be traced to one commit within a minute.

:::concept Key Concept
The repository is the contract between your team, your pipeline, and your auditors. Trunk-based development with small, reviewed, signed pull requests minimizes both the wait time (lead time) and the blast radius (failure cost) of every change. Branch protection turns your security policy into machine-enforced reality; commit hygiene turns it into auditable evidence.
:::
