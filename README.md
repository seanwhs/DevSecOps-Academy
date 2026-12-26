# DevSecOps Academy — Foundations & Practice

A complete, FOSS learning ecosystem for DevSecOps: a full-length book, a lab workbook with answer keys, a build-it-yourself tutorial series, a deterministic pipeline simulator, training materials with speaker notes, and a React 19 + TypeScript 3D learning portal — all **Draft Edition**, all free.

**Author:** Sean Wong — Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments, and helps engineers and technical leaders move from experimental AI pilots to resilient production systems.

## Repository layout

```text
devsecops-academy/
├── README.md                  ← you are here
├── LICENSE                    MIT (code) · CC BY-SA 4.0 (text & figures)
├── THIRD_PARTY_NOTICES.md     every direct dependency, license, upstream URL
├── .github/workflows/
│   └── deploy-pages.yml       audits → tests → builds → Playwright → Pages deploy
├── scripts/
│   ├── audit/audit-repo.mjs   runnable gates A-01…A-07 (see below)
│   ├── docgen/                docx generators for every book/training artifact
│   └── gen-content.py         portal content JSON from the book sources
├── app/                       PipelineForge — deterministic DevSecOps pipeline simulator
│   ├── src/engine/            pure TS engine: stages, gates, seeded RNG, scanners, SBOM
│   ├── src/cli/               zero-dependency CLI (run | scenarios | explain)
│   ├── src/storage/           memory / localStorage / IndexedDB adapters
│   ├── src/web/               browser sandbox (built into the portal, relative base)
│   ├── src/tests/fixtures/    workbook lab specimens (planted flaws, plans, secrets)
│   └── tests/                 Vitest suites (34 tests, deterministic teardown)
├── books/
│   ├── main-book.docx/.pdf    12 chapters, ~28,000 words, figures + cartoons, Draft Edition
│   ├── companion-workbook.docx/.pdf   labs, pitfall traps, worksheets, full answer keys
│   ├── charts/                generated figures (matplotlib + AI cartoons, CC BY-SA 4.0)
│   └── src/                   the markdown sources every artifact is generated from
├── training/
│   ├── slide-deck.pptx/.pdf   24 slides, full speaker notes + lab cues
│   ├── trainer-guide.docx/.pdf   timetable, demo scripts, misconceptions, troubleshooting
│   ├── student-guide.docx/.pdf   prep checklist, weekly summaries, checkpoints, action plan
│   └── trainer-guide.md, student-guide.md, trainer-guide source markdown
├── tutorials/                 part-00…part-08: Target → Concept → Implementation → Verification
└── website/                   React 19 + TypeScript + Tailwind + Router v7 + R3F portal
    ├── public/content/        generated JSON corpus + quiz bank + attributions
    ├── public/downloads/      every PDF/PPTX artifact, direct download
    ├── public/app/            the built PipelineForge sandbox (relative base)
    ├── src/                   TS/TSX only: reader, sandbox, 3D game, quizzes, uploader
    └── tests/                 Vitest + Testing Library (24 tests) + Playwright smoke
```

## Quick start

```bash
# Reference application (PipelineForge)
cd app && npm ci && npm test && npm run build
node dist-cli/cli.js run --scenario supply-chain --seed 42 --policy strict

# Learning portal
cd website && npm ci && npm test && npm run build   # → dist/ with 404.html fallback
npm run preview                                      # http://localhost:4173

# Full audit gates (licenses, hygiene, schemas, base, lockfiles)
node scripts/audit/audit-repo.mjs
```

## GitHub Pages deployment

The portal builds with a sub-path base and ships a `404.html` fallback:

- `website/vite.config.ts`: `const base = process.env.VITE_BASE ?? "/";` and the build copies `dist/index.html` → `dist/404.html`.
- Router: `<BrowserRouter basename={import.meta.env.BASE_URL}>`.
- The embedded sandbox (`website/public/app/`) is built with `base: "./"` so its assets are relative — verified by audit gate A-04.
- `.github/workflows/deploy-pages.yml` runs audits, both test suites, both builds (`VITE_BASE: /${{ github.event.repository.name }}/`), Playwright smoke, and deploys `website/dist` to Pages.
- Local verification of the sub-path build: `VITE_BASE=/RepoName/ npm run build && npx serve dist -s`.

## Audit gates (run locally or in CI)

| Gate | Verifies |
| --- | --- |
| A-01 FOSS & License | LICENSE + THIRD_PARTY_NOTICES coverage of every direct dependency; no proprietary SDKs |
| A-02 Artifact & hygiene | no `node_modules`, scraper debris (hts-cache/.whtt/hts-log/cdn-cgi), TODO/FIXME/XXX, placeholder text, AWS-shaped secrets |
| A-03 Portal purity | `website/src` is TS/TSX only; BrowserRouter with BASE_URL basename |
| A-04 Sandbox base | app bundle uses relative `./` assets, no absolute `/` leaks |
| A-05 Quiz schema | every quiz item has an in-range answer and a rationale |
| A-06 Pages fallback | `dist/404.html` present; workflow carries VITE_BASE/deploy-pages steps |
| A-07 Lockfile parity | every direct dependency present in `package-lock.json` (npm ci safe) |

## Learning paths

- **Self-paced:** read the [main book](books/main-book.pdf) → run the [workbook labs](books/companion-workbook.pdf) against PipelineForge → build along with the [tutorial series](tutorials/part-00-introduction.md) → take the portal assessments.
- **Six-week cohort:** use the [trainer guide](training/trainer-guide.pdf), [slide deck](training/slide-deck.pptx), and [student guide](training/student-guide.pdf) — week-by-week timetable with demo scripts and checkpoints.
- **Reproduce anything:** the simulator is deterministic by seed; every finding, gate decision, and lab result can be replayed exactly.

## Licenses

- Code, scripts, and the simulator: **MIT** (see LICENSE).
- Book text, workbook content, tutorials, training material, and figures: **CC BY-SA 4.0**.
- Dependency licenses: THIRD_PARTY_NOTICES.md · Media attribution: `website/public/content/attributions.json`.

All companies, numbers, and incidents not attributed to public sources are illustrative teaching fictions (Merlion Pay is not real; its failures are). Every figure is labeled as sample data or illustrative modeling parameters.
