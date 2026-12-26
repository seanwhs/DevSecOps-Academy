# Part 3 — The Seeded RNG: Deterministic Findings

**Status: Completed | Active: this part | Next: [Part 4 — Scanner Simulations](part-04-scanner-simulations.md)**

## The Target

A platform-independent, seedable random source with a small distribution toolkit (`chance`, `pick`, `gauss`), used by every scanner simulation so runs are reproducible.

## The Concept

Chapter 1's labs depend on reproducibility: the same `--seed` must reproduce the same findings. The standard trick is a pure generator — mulberry32, a 32-bit PRNG that is tiny, fast, and has adequate statistical quality for simulation — wrapped in a facade that forbids accidental use of `Math.random()` inside the engine.

```typescript
// src/engine/rng.ts
export interface Rng {
  next(): number;                        // [0, 1)
  chance(p: number): boolean;            // true with probability p
  pick<T>(items: readonly T[]): T;       // uniform choice
  gauss(mean: number, sd: number): number;
}

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = (mean: number, sd: number) => {
    // Box–Muller from two uniforms
    const u1 = 1 - next(), u2 = next();
    return mean + sd * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
  return { next, chance: (p) => next() < p, pick: (items) => items[Math.floor(next() * items.length)], gauss };
}
```

## The Implementation

Stages receive the `Rng` through `RunContext` — never create randomness ad hoc. The clock is injected the same way (`ctx.today`), so time-dependent behavior (exception expiry, certificate dates) is testable:

```typescript
export interface RunContext {
  scenario: string;
  seed: number;
  rng: Rng;
  today: string;          // ISO date, injected
  policy: GatePolicy;
  state: RunState;        // findings so far, artifacts, flags
}
```

The scenario registry composes stages differently per scenario and mixes seeds with scenario ids so two scenarios with the same numeric seed still differ: the effective seed is `hash(scenario) ^ seed` using the Part 1 FNV digest.

## The Verification

- `npm test -- rng` asserts: identical seeds produce identical 10,000-step sequences; `chance(0.7)` over 10,000 draws lands within ±2% of 70%; `gauss(0, 1)` has mean within ±0.05 and sd within ±0.1.
- `node dist-cli/cli.js run --scenario first-pipeline --seed 42 --json | sha256sum` twice → identical hashes. Determinism proven at the CLI boundary, not just the unit level.

## Common Mistakes

Reusing one Rng across parallel stage executions changes draw order and breaks reproducibility — the runner executes sequentially by design; if you parallelize later, give each stage a *derived* seed (`hash(parentSeed + stageId)`). Calling `Math.random()` "just for log lines" — no: logs are evidence, evidence must be reproducible.
