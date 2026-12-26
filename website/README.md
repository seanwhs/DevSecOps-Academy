# The Portal (`website/`)

React 19 + TypeScript 5 + Tailwind CSS 4 + React Router DOM v7 + React Three Fiber 9 (`@react-three/drei` 10) + highlight.js. shadcn/ui-style components live in `src/components/ui` (cva + clsx + tailwind-merge, copy-in convention). **No plain HTML/JS/MPA clones** — `src/` is TS/TSX only (audit gate A-03).

## Run locally

```bash
npm ci
npm test          # Vitest + Testing Library (24 tests)
npm run dev       # http://localhost:5173
npm run build     # typecheck + vite build + dist/index.html → dist/404.html
npm run preview   # serve the production build on :4173
npm run e2e       # Playwright smoke suite (needs `npx playwright install chromium`)
```

## GitHub Pages sub-path verification

```bash
VITE_BASE=/RepoName/ npm run build
npx serve dist -s     # deep links like /live-demo work via 404.html fallback
```

`vite.config.ts` uses `const base = process.env.VITE_BASE ?? "/";` and the build script copies
`dist/index.html` → `dist/404.html`. The router mounts `<BrowserRouter basename={import.meta.env.BASE_URL}>`.

## Routes

| Route | Page | Notes |
| --- | --- | --- |
| `/` | Home | hero + ecosystem cards + mastery snapshot |
| `/library` | Library | all four documents, search across chapter text, kind filter |
| `/library/:slug` | Reader | chapter navigation, in-document search, **rigor toggles** (Applied/Analytical/Deep-Dive, persisted per document), syntax highlighting (highlight.js), figure rendering |
| `/live-demo` | Live Demo | sandboxed iframe (`allow-scripts allow-same-origin allow-forms`) embedding the built PipelineForge bundle; **Reset / Sandbox State**, **View Source / Open Tutorial Step**, **Full-screen** controls |
| `/game` | Pipeline Defense 3D | lazy-loaded R3F scene; explicit WebGL probe + non-crashing fallback panel; context-loss guarded |
| `/assessments` | Assessments | schema-validated quiz bank (every item has answer + rationale), scoring with explanations, JSON/CSV problem-bank export, mastery tracker with export/import/CSV/reset |
| `/uploader` | Uploader | drag-and-drop/file-picker library: MIME+size+name validation, IndexedDB persistence, manifest JSON export/import, safe removal |
| `/downloads` | Downloads | direct links to every book/training artifact in `public/downloads` |
| `/about` | About | author bio and ecosystem map |
| `*` | 404 | mirrors `dist/404.html` behavior |

## Client-side sandbox adapter

The Live Demo never calls a server: the embedded bundle persists run history through the same storage
adapters as the CLI (`app/src/storage`) — IndexedDB when available, localStorage fallback, memory last.
When offline it shows "Running in client-side sandbox mode" and keeps working. Portal controls talk to
the iframe over a minimal `postMessage` protocol (`pipelineforge:reset`, `pipelineforge:run`).

## Tests

- `tests/unit.test.ts` — quiz validation/scoring/CSV (rationale gate), mastery normalize/import/export/CSV, rigor classification + persistence, uploader validation/kinds/manifest, markdown parser, content search.
- `tests/components.test.tsx` — Library filters (RTL), Reader rigor toggles with localStorage round-trip, ToggleGroup a11y, Uploader graceful degradation.
- `tests/e2e/smoke.spec.ts` — Playwright: routes, 404 fallback, sandbox iframe + controls, 3D canvas-or-fallback, assessments scoring, downloads presence, zero console/page errors (CI runs it against the preview build).
