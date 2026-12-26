# Part 7 — The Browser Sandbox: Building Into the Portal

**Status: Completed | Active: this part | Next: [Part 8 — Tests, Audits, and CI/CD](part-08-tests-ci.md)**

## The Target

A small typed web UI that runs scenarios in the browser, persists history through the Part 6 adapter, and builds with **relative base** into `website/public/app/` — ready for the portal's sandboxed iframe.

## The Concept

The portal embeds this bundle in a same-origin iframe (no `sandbox` attribute: combining `allow-scripts` with `allow-same-origin` would not isolate it), with Reset, Full-screen, and View-Source controls living in the *portal* (they postMessage and reload the iframe). The bundle itself must therefore be self-contained and relative: `vite.config.ts` sets `base: "./"` and `build.outDir` to the portal's public folder, so GitHub Pages sub-path deployment never leaks absolute `/assets/...` URLs.

```typescript
// vite.config.ts (app)
export default defineConfig({
  base: "./",
  build: { outDir: "../website/public/app", emptyOutDir: true },
});
```

The UI is a typed mini-app: a scenario picker, seed input, policy profile select, a run button that calls the engine (the same `runStages` the CLI uses), a verdict banner, a stage table, and the run history list backed by the storage adapter. An offline banner renders when `navigator.onLine === false` — "Running in client-side sandbox mode: runs persist only in this browser."

## The Implementation

The sandbox exposes a tiny `postMessage` API so portal controls work without the bundle knowing about the portal:

```typescript
// src/web/bridge.ts
window.addEventListener("message", (ev) => {
  if (ev.data?.type === "pipelineforge:reset") { void adapter.clear(); rerender(); }
  if (ev.data?.type === "pipelineforge:run") { void runScenario(ev.data.scenario, ev.data.seed); }
});
```

State handling is a plain event-emitter store (no framework dependency — the sandbox must stay a few kilobytes and load instantly inside the iframe). Rendering is `innerHTML` from typed templates with explicit escaping for any dynamic string; there is no user-supplied HTML anywhere.

## The Verification

- `npm run build:web` writes `website/public/app/index.html` plus hashed assets — grep the built HTML for `src="./` (relative) and confirm zero `src="/` occurrences. The Part 8 audit script enforces this mechanically.
- Open the built page directly from disk or via `npx serve website/public/app` — the sandbox runs offline, saves runs, and honors Reset (history empties).

## Common Mistakes

Leaving `base: "/"` — the portal deployment breaks silently until the audit catches it. Reaching into `window.parent` beyond the documented message protocol — the sandbox must work standalone too, or the E2E "View Source" control has nothing to embed.
