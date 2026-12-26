# Part 2 — Gates and Policies: Security as Configuration

**Status: Completed | Active: this part | Next: [Part 3 — The Seeded RNG](part-03-seeded-rng.md)**

## The Target

Policy objects that turn Chapter 1's gate rules into configuration: `block` severity lists per scanner, exception registers with expiry, and a policy profile switch (`relaxed` / `standard` / `strict`).

## The Concept

A gate is a predicate over findings. The insight from the book is that **thresholds are policy**, so they live in data, not in code branches. Three profiles ship with the simulator, matching the book's rollout guidance: `relaxed` blocks only verified secrets, `standard` blocks criticals and reachable highs, `strict` blocks everything the book's Chapter 5 threshold arithmetic recommends.

```typescript
// src/engine/policies.ts (shape)
export interface GatePolicy {
  secrets: { blockOnVerified: boolean };
  sca: { block: Severity[]; requireReachableForHigh: boolean };
  sast: { block: Severity[]; allowSuppressed: boolean };
  imageScan: { block: Severity[] };
  deploy: { requireCanaryGates: boolean; autoRollback: boolean };
}
export const PROFILES: Record<"relaxed" | "standard" | "strict", GatePolicy> = { /* ... */ };
```

## The Implementation

Evaluation is a pure function over the findings a stage produced:

```typescript
// src/engine/gates.ts
export function evaluateGate(stage: StageResult, policy: GatePolicy): "passed" | "blocked" {
  const blocking = policy.sca.block;
  return stage.findings.some(f =>
    blocking.includes(f.severity) && !(policy.sca.requireReachableForHigh && f.reachable === false)
  ) ? "blocked" : "passed";
}
```

Exceptions get first-class treatment — the book's exception register becomes typed data with an expiry check performed against the (injected) clock:

```typescript
export interface Exception { findingId: string; reason: string; owner: string; expires: string; }
export function isExcepted(finding: Finding, exceptions: Exception[], today: string): boolean {
  return exceptions.some(e => e.findingId === finding.id && e.expires >= today);
}
```

## The Verification

- `npm test -- gates` covers: severity-threshold blocking, reachability exemption, expired exceptions no longer exempting, and profile switching (the same run passes under `relaxed` and blocks under `strict`).
- Run `node dist-cli/cli.js run --scenario supply-chain --seed 42 --policy relaxed` and again with `--policy strict`: the verdict must differ. That diff is the whole point of policy-as-code.

## Common Mistakes

Encoding thresholds in strings ("block high and above") — partial order bugs creep in; use explicit severity arrays. Silent exception drift: an exception without an expiry must be a type error, which is why `expires` is required.
