# Part 5 — The Command-Line Interface

**Status: Completed | Active: this part | Next: [Part 6 — Storage Adapters](part-06-storage-adapters.md)**

## The Target

A zero-dependency CLI: `run`, `scenarios`, and `explain` subcommands, human and JSON output, policy and seed flags — plus `npm link`-style `bin` wiring so `pipelineforge` is a real command.

## The Concept

The CLI is a thin shell over the engine: parse arguments, pick a scenario from the registry, construct the `RunContext` (seed hashing, policy profile, injected clock), run, print. Keeping parsing separate from execution is what lets the browser sandbox (Part 7) reuse the exact same execution path.

## The Implementation

Argument parsing is deliberately hand-rolled (no dependency, ~40 lines): flags `--seed <n>`, `--policy <profile>`, `--json`, `--out <file>`, `--list`. The report printer formats the stage table the book's Chapter 0 walkthrough shows — durations, digests, verdicts — and the JSON output is the same object serialized stably (fixed key order) so hashes are meaningful:

```typescript
// src/cli/cli.ts (dispatch, essentials)
const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "run") {
  const opts = parseArgs(rest);
  const scenario = getScenario(opts.scenario);
  const ctx = makeContext(scenario, opts);
  const run = runStages(scenario.stages, ctx);
  if (opts.out) fs.writeFileSync(opts.out, JSON.stringify(run, null, 2));
  process.exit(run.verdict === "passed" ? 0 : 1);
}
```

Note the exit code: `blocked` and `failed` runs exit non-zero. The CLI behaves like a real pipeline stage — CI can use it as a gate, which is exactly how the Capstone lab wires it.

## The Verification

- `npm test -- cli` exercises the parser and the exit-code contract with an in-process harness (no `child_process` in unit tests; the smoke script in Part 8 does one real end-to-end spawn).
- Manual checks from the book's Appendix B all work: `run --scenario supply-chain --seed 42 --policy strict`, `scenarios`, `explain gate:sca`.

## Common Mistakes

Printing to stdout inside the engine (breaks browser reuse and JSON piping). Logging randomness — if a log line carries finding ids, it must come from the seeded Rng like everything else.
