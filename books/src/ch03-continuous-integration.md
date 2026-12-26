# Chapter 3 — Continuous Integration: Build and Test Automation

:::frame
What — a CI system that compiles, tests, and verifies every commit within minutes, using disposable environments and feature flags to decouple release from deploy. | Why — integration failures and regressions are cheapest when found by a machine in five minutes, not by a human in five weeks. | When — the moment more than one person contributes to the same repository (which is almost always). | How — a fast test pyramid, deterministic builds, disposable infrastructure, and flags that separate shipping code from releasing features.
:::

## 3.1 What "Continuous" Actually Means

Continuous Integration (CI) is the practice of merging every developer's work into main at least daily, with an automated build and test run verifying each merge. The word "continuous" is doing real work: integration problems — incompatible interfaces, conflicting migrations, subtle double-charges from a payment refactor — grow with the time between merges. Merge daily and conflicts are minutes of conversation; merge in six weeks and they are a forensic project. The CI server (or hosted equivalent) is simply the enforcement mechanism: it runs the same verification for every commit, in a clean environment, and makes the result visible to everyone.

A minimal-but-honest CI run for the Merlion Pay payment service looks like this:

```yaml
# .github/workflows/ci.yml (excerpt) — pipeline as code
name: ci
on:
  pull_request:
  push: { branches: [main] }
jobs:
  build-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm }
      - run: npm ci                    # exact install from the lockfile
      - run: npm run typecheck         # types are the cheapest test
      - run: npm run test:unit -- --coverage
      - name: Integration tests
        run: docker compose up --wait && npm run test:integration
      - uses: actions/upload-artifact@v4
        with: { name: coverage-report, path: coverage/ }
```

Three details in those nine steps encode hard-won wisdom. `npm ci` instead of `npm install` refuses to run unless the lockfile and manifest agree, which makes builds reproducible. The integration tests run against a database started by `docker compose`, created fresh for this run and thrown away after — a disposable environment means no "works on my machine," and no test data leaking between runs. And the typecheck runs before the tests because types are the fastest signal available: a type error fails in seconds, while a unit-test failure usually takes minutes to even reach.

## 3.2 The Test Pyramid, Honestly Applied

The test pyramid says: many fast unit tests at the base, fewer integration tests in the middle, a handful of end-to-end tests at the tip. It is a cost heuristic, not a religion — each layer trades speed and stability for realism.

| Layer | Verifies | Typical runtime | Failure meaning |
| --- | --- | --- | --- |
| Unit | A function or class in isolation | Seconds total | Code is wrong — fix it now |
| Integration | Components against real dependencies (DB, queue) | Minutes | Wiring or contract is wrong |
| End-to-end | A user journey through the real system | Tens of minutes | The product is broken for a user |

The pyramid's deepest practical rule is **determinism**. A test that fails once in twenty runs is worse than no test at all: the team learns to click "retry," and then the CI result means nothing. Flakiness usually comes from hidden shared state — a database not reset between tests, a timestamp compared for equality, a port collision. Treat a flaky test as a bug in the test, quarantine it immediately (so it stops poisoning main), and fix it within the sprint. Merlion Pay's rule of thumb became "the pipeline must be boring": any red build is a real signal, and anyone may revert anyone's commit to make main green again, no apology required.

## 3.3 Feature Flags: Decoupling Ship from Release

Once CI is green, when should the change reach users? Traditional thinking says release, which is why releases were rare and terrifying. **Feature flags** break that coupling: the code ships inside every deployment, but a runtime switch decides who sees it. This is one of the highest-leverage practices in the whole ecosystem, because it converts a launch from an event into a configuration change.

- **Release flags** hide incomplete features, enabling trunk-based development (Chapter 2).
- **Experiment flags** route a percentage of traffic to compare outcomes.
- **Operational flags** (kill switches) turn off a fragile subsystem during incidents without a redeploy.

```typescript
// A deliberately simple flag service; production systems add caching + audit logs
export type Flag = { name: string; enabled: boolean; rollout: number };

export function isEnabled(flag: Flag, userId: string): boolean {
  if (!flag.enabled) return false;
  // stable hash → deterministic rollout, same user always sees the same answer
  const bucket = hash(`${flag.name}:${userId}`) % 100;
  return bucket < flag.rollout;
}
```

The flag in that snippet has one property that matters more than the feature it gates: `isEnabled` is deterministic per user, so a user either has the feature or does not, consistently — which is both a UX requirement and a testing requirement.

Flags carry two obligations that teams learn the hard way. First, **flags are code and must be tested and reviewed as code**; a flag that crashes when absent from config has just made every deployment risky. Second, **flags must be retired**: an inventory of eight hundred stale flags is an untestable combinatorial space and a standing security question ("can this flag be flipped by a crafted request?"). Merlion Pay's fix was a "flag debt" review every second Friday, with a bot filing issues for flags older than sixty days.

:::pitfall Pitfall Trap
The Always-True Cleanup. A team ships a flag, removes the UI that sets it, and leaves the `if (flags.legacyCheckout)` branch dead but present — with a second code path that only executes for the two users who somehow still receive `legacyCheckout: true`. Untested, unmonitored, unreviewed for two years, it becomes the vulnerability of the quarter. Fix: flag removal is a tracked task with a PR deleting both the switch and the dead branch, verified by a CI check that fails when a flag exceeds its expiry date.
:::

## 3.4 Build Once, Promote Everywhere

A subtle and consequential CI rule: **build each artifact exactly once** and promote that same artifact through environments. The pipeline builds one container image, tags it with an immutable digest, and the very same bytes move dev → staging → production. The failure mode this prevents is the "rebuild per environment" habit, where the image tested at 10 a.m. is not the image deployed at 4 p.m., because a dependency floated between builds. With build-once, the deployment stage's job is not "make a thing" but "move a known thing," and rollback is "move the previous known thing back." This is the foundation for the provenance gates from Chapter 1: an auditor (or an incident responder at 3 a.m.) can state with confidence exactly which source produced exactly which running bytes.

## 3.5 What Good Looks Like

- A commit to main or any PR triggers an automated build and test run within a minute, finishing in under fifteen.
- Tests are deterministic; flaky tests are quarantined and fixed, never retried into meaninglessness.
- Environments are disposable; nothing depends on a snowflake test server.
- Incomplete features ride to production invisibly behind tested, expiring feature flags.
- Every environment runs the identical artifact digest built once by CI.

:::concept Key Concept
CI is the practice of integrating small and verifying automatically: a clean build, a deterministic test pyramid, disposable environments, and feature flags that decouple shipping from releasing. Its product is not just a green checkmark but a stream of verified, immutable artifacts whose provenance the whole rest of the pipeline depends on.
:::
