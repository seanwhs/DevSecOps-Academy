# Part 1 — The Engine Skeleton: Stages, Artifacts, and Verdicts

**Status: Completed | Active: this part | Next: [Part 2 — Gates and Policies](part-02-gates-and-policies.md)**

## The Target

A type-safe pipeline model that can execute a fixed list of stages in order, attach artifacts, and produce a verdict — runnable from tests, with no I/O.

## The Concept

The engine's vocabulary comes straight from Chapter 1 of the book. A **stage** has an id, a kind, a duration, and a result. An **artifact** is an immutable output with a deterministic digest (FNV-1a over the artifact's content — cheap, stable, dependency-free). A **run** is the ordered record of stage results ending in a verdict: `passed`, `blocked`, or `failed`.

```typescript
// src/engine/types.ts (core shape)
export type Severity = "info" | "low" | "medium" | "high" | "critical";
export type StageKind = "build" | "test" | "sast" | "sca" | "secrets" | "image-scan" | "sbom" | "deploy" | "monitor";

export interface Artifact { name: string; digest: string; bytes: number; }
export interface Finding { id: string; stage: StageKind; severity: Severity; title: string; detail: string; reachable?: boolean; rule?: string; }
export interface StageResult { stage: StageKind; status: "passed" | "blocked" | "failed"; durationMs: number; artifacts: Artifact[]; findings: Finding[]; }
export interface PipelineRun { scenario: string; seed: number; verdict: "passed" | "blocked" | "failed"; stages: StageResult[]; startedAt: string; }
```

## The Implementation

The runner walks stages sequentially and collects results. Digests use a small FNV-1a implementation so runs are reproducible across platforms:

```typescript
// src/engine/digest.ts
export function fnv1a(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
```

```typescript
// src/engine/runner.ts (core loop, simplified from the shipped code)
export function runStages(stages: StageDefinition[], ctx: RunContext): PipelineRun {
  const results: StageResult[] = [];
  let verdict: PipelineRun["verdict"] = "passed";
  for (const stage of stages) {
    const result = stage.execute(ctx);       // pure: reads seeded RNG + state
    results.push(result);
    if (result.status === "blocked" || result.status === "failed") {
      verdict = result.status;
      break;                                  // a gate stops the line
    }
  }
  return { scenario: ctx.scenario, seed: ctx.seed, verdict, stages: results, startedAt: ctx.startedAt };
}
```

## The Verification

- `npm test -- engine` passes the type and digest suites: identical inputs produce identical digests, stage order is preserved, and a failing stage short-circuits the run.
- The runner contains no `Date.now()` or `Math.random()` — grep the file and confirm; time comes from the injected context (Part 3) so tests are deterministic.

## Common Mistakes

Hiding I/O inside a stage (a stage that "logs" to stdout breaks browser reuse — return strings, let callers print). Mutating findings arrays across stages (stages must own their results; the report assembly in Part 4 aggregates).
