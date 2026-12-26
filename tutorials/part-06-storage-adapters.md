# Part 6 — Storage Adapters: In-Memory, localStorage, IndexedDB

**Status: Completed | Active: this part | Next: [Part 7 — The Browser Sandbox](part-07-browser-sandbox.md)**

## The Target

One storage interface with three implementations — in-memory (CLI/tests), localStorage (light persistence), IndexedDB (the portal sandbox's run history) — selected at runtime by feature detection.

## The Concept

The sandbox banner on the portal says "Running in client-side sandbox mode": runs persist only in your browser, via the same adapter interface the CLI uses in memory. The interface is minimal and synchronous-shaped with async implementations:

```typescript
// src/storage/types.ts
export interface StorageAdapter {
  saveRun(run: PipelineRun): Promise<void>;
  listRuns(limit?: number): Promise<PipelineRun[]>;
  clear(): Promise<void>;
}
```

The IndexedDB adapter wraps the raw API in promises with a tiny helper — no external dependency — and handles the two real-world quirks: versioned schema upgrades (`onupgradeneeded` creating the `runs` object store keyed by `startedAt`) and private-mode failures (Safari), which fall back to the memory adapter with a warning the sandbox UI surfaces.

## The Implementation

```typescript
// src/storage/idb.ts (essentials)
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("pipelineforge", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("runs", { keyPath: "startedAt" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
```

Selection logic: `typeof indexedDB !== "undefined" ? new IdbAdapter() : typeof localStorage !== "undefined" ? new LsAdapter() : new MemoryAdapter()` — wrapped in a factory that also accepts an explicit override, which is what the tests use to inject the memory adapter for deterministic teardown.

## The Verification

- `npm test -- storage` uses `fake-indexeddb`-free pure JS: the localStorage adapter runs against a stubbed `globalThis.localStorage`; the IndexedDB adapter's schema-upgrade logic is tested by extracting the `onupgradeneeded` handler into a pure function and asserting store creation.
- Round-trip property: save N runs, list, deep-equal. Clear leaves zero. Every test tears down with `await adapter.clear()` — deterministic teardown, per the test-gate requirements.

## Common Mistakes

Storing class instances with methods (IndexedDB structured-clones data only — store plain `PipelineRun` objects). Forgetting the private-mode fallback: the sandbox must degrade to memory and *say so*, never silently lose history.
