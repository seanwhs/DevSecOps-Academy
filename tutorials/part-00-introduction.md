# Part 0 — Introduction, Architecture, and Setup

**Status: Completed — series ready | Active: this part | Next: [Part 1 — The Engine Skeleton](part-01-engine-skeleton.md)**

Welcome to the *PipelineForge* build series. Across eight parts you will build, test, and ship a complete DevSecOps pipeline simulator — the same one used by the Companion Workbook labs and embedded as a live sandbox in the learning portal. Everything is TypeScript 5 on Node.js 22 LTS, everything is FOSS, and every part ends with tests that prove it works.

## The Target

By the end of this part you will have the repository running locally: the simulator's CLI executing its first scenario, the test suite green, and the web sandbox building to the portal's `public/app/` folder. You will also understand the architecture you are about to build.

## The Concept

PipelineForge models a delivery pipeline as **typed stages connected by machine-evaluated gates** — the mental model of Chapter 1 of the main book. The architecture has four layers, deliberately mirroring the book:

```text
┌──────────────────────────────────────────────────────┐
│  web/       Browser sandbox UI (built into portal)   │
├──────────────────────────────────────────────────────┤
│  cli/       Command-line runner + scenario registry  │
├──────────────────────────────────────────────────────┤
│  engine/    Pure logic: stages, gates, findings,     │
│             seeded RNG, policies, SBOM, reports      │
├──────────────────────────────────────────────────────┤
│  storage/   Pluggable persistence: in-memory (CLI),  │
│             IndexedDB/localStorage (browser sandbox) │
└──────────────────────────────────────────────────────┘
```

The engine imports nothing platform-specific, which is what lets the same code run in Node (CLI) and in a browser iframe (sandbox). Determinism comes from a seeded RNG (Part 3): the same scenario and seed always produce the same findings — the property that makes the labs gradeable and the tests meaningful.

## The Implementation

```bash
# Prerequisites: Node.js >= 22 (check with node -v)
git clone <this-repo> devsecops-academy && cd devsecops-academy/app
npm ci          # exact install from the locked dependency graph
npm run build   # typecheck + CLI build + web sandbox bundle
npm test        # Vitest suite — all green
node dist-cli/cli.js run --scenario first-pipeline --seed 42
```

The final command runs the first scenario end to end. You should see a stage-by-stage report and a final verdict — `passed` or `blocked` with the gate that stopped the line. The repository layout you are working in:

```text
app/
├── src/
│   ├── engine/      # pure simulation logic (Parts 1–4)
│   ├── cli/         # command-line interface (Part 5)
│   ├── storage/     # persistence adapters (Part 6)
│   ├── web/         # browser sandbox UI (Part 7)
│   └── tests/       # Vitest suites + lab fixtures (Part 8)
├── vite.config.ts   # web build: base './', outDir → website/public/app/
├── tsconfig.json    # strict TypeScript, no emit for typecheck
└── package.json
```

## The Verification

- `npm test` exits 0 with every suite green.
- `node dist-cli/cli.js scenarios` lists eight scenarios, from `first-pipeline` to `audit-week`.
- `npm run build:web` produces `../website/public/app/index.html` with **relative** asset paths (`./assets/...`) — a hard requirement for the portal's GitHub Pages deployment, verified in Part 8's audit.
- No network access is needed at runtime: the engine, CLI, and sandbox are fully client-side.

## What You Built and Why It Matters

A deterministic, dependency-free simulation core is the reference implementation of the book's central claim: pipeline policy expressed as code is testable, reproducible, and auditable. Every later part adds capability *without* weakening those properties — and the tests you write along the way are the evidence.
