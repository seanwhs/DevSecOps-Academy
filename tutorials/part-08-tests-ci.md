# Part 8 — Tests, Audits, and CI/CD

**Status: Completed — series complete | Active: this part | Next: build the portal ([website README](../website/README.md)) or run the [Capstone](../books/companion-workbook.pdf)**

## The Target

The full verification net: Vitest unit/integration suites with deterministic teardown, the repo audit script, and the GitHub Actions workflow that builds, tests, audits, and deploys the portal to GitHub Pages with the correct `VITE_BASE`.

## The Concept

The audit gates from the master checklist are enforced by `scripts/audit/audit-repo.mjs`, runnable locally (`npm run audit:all`) and in CI. It checks: FOSS licensing artifacts (LICENSE, THIRD_PARTY_NOTICES coverage of direct deps), artifact hygiene (no `node_modules`, no scraper debris, no TODO markers in shipped sources), portal source purity (`website/src` is TypeScript/TSX only — no plain `.js`/`.jsx` entry points), quiz-bank schema integrity (every item has an answer and a rationale), the sandbox's relative-base build, and the `404.html` copy in the built portal.

## The Implementation

The CI workflow (`.github/workflows/deploy-pages.yml`) runs the same steps a maintainer runs locally:

```yaml
jobs:
  build-deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22, cache: npm, cache-dependency-path: '**/package-lock.json' }
      - run: npm ci --prefix app        && npm test --prefix app
      - run: npm ci --prefix website    && npm test --prefix website
      - run: npm run build --prefix app         # CLI + sandbox bundle → website/public/app
      - run: npm run build --prefix website
        env: { VITE_BASE: /${{ github.event.repository.name }}/ }
      - run: node scripts/audit/audit-repo.mjs  # gates: licenses, hygiene, schema, base
      - uses: actions/upload-pages-artifact@v3
        with: { path: website/dist }
      - uses: actions/deploy-pages@v4
```

Test determinism rules applied across both packages: no wall-clock reads (injected `today`), seeded RNG everywhere, `await adapter.clear()` teardown, and `fake-indexeddb`-style in-memory storage in unit scope. E2E (Playwright) covers route rendering, the 404 fallback, sandbox controls, and zero console errors — run it in CI with the published build (`vite preview`).

## The Verification

- `npm run audit:all` from the repository root exits 0 with the full checklist printed.
- `npm test` in both `app/` and `website/` passes; `npx playwright test` passes against the preview build.
- Pushing to GitHub produces a green workflow run and a live portal at `https://<user>.github.io/<repo>/` — deep links like `/live-demo` work because `dist/index.html` was copied to `dist/404.html` at build time.

## Where You Are Now

You have built the entire ecosystem: a deterministic engine, policy-as-code gates, four scanner models, a CLI, storage adapters, a sandbox bundle, and the verification net that keeps it honest. Run the workbook's Capstone next — you now have the simulator *and* the mental model it was built to teach.
