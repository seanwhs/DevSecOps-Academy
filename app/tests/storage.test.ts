/**
 * Storage adapter tests: schema upgrade extraction, localStorage round-trip
 * with a stubbed global, factory selection. Deterministic teardown.
 */
import { describe, expect, it, vi, afterEach } from "vitest";
import {
  applySchemaUpgrade, createStorage, IndexedDbAdapter, LocalStorageAdapter,
} from "../src/storage/index.js";
import { executeRun } from "../src/engine/scenarios.js";

afterEach(async () => {
  vi.restoreAllMocks();
});

describe("schema upgrade (extracted pure handler)", () => {
  it("creates the runs object store when missing", () => {
    const names: string[] = [];
    const fakeDb = {
      objectStoreNames: { contains: (n: string) => names.includes(n) },
      createObjectStore: (n: string, opts: unknown) => {
        names.push(n);
        return { name: n, opts };
      },
    } as unknown as IDBDatabase;
    applySchemaUpgrade(fakeDb);
    expect(names).toContain("runs");
  });

  it("is idempotent when the store already exists", () => {
    const fakeDb = {
      objectStoreNames: { contains: () => true },
      createObjectStore: () => {
        throw new Error("must not be called");
      },
    } as unknown as IDBDatabase;
    expect(() => applySchemaUpgrade(fakeDb)).not.toThrow();
  });
});

describe("LocalStorageAdapter round-trip with a stubbed storage", () => {
  it("save/list/clear", async () => {
    const backing = new Map<string, string>();
    const stub = {
      getItem: (k: string) => backing.get(k) ?? null,
      setItem: (k: string, v: string) => void backing.set(k, v),
      removeItem: (k: string) => void backing.delete(k),
    } as unknown as Storage;
    const adapter = new LocalStorageAdapter(stub);
    const run = executeRun({ scenario: "audit-week", seed: 9, policyProfile: "standard" });
    await adapter.saveRun(run);
    const list = await adapter.listRuns();
    expect(list.length).toBe(1);
    expect(list[0]?.scenario).toBe("audit-week");
    expect(list[0]?.verdict).toBe(run.verdict);
    await adapter.clear();
    expect((await adapter.listRuns()).length).toBe(0);
  });

  it("degrades silently on quota errors (read path still works)", async () => {
    const stub = {
      getItem: () => null,
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
      removeItem: () => {},
    } as unknown as Storage;
    const adapter = new LocalStorageAdapter(stub);
    const run = executeRun({ scenario: "first-pipeline", seed: 3, policyProfile: "relaxed" });
    await expect(adapter.saveRun(run)).resolves.toBeUndefined();
    await expect(adapter.listRuns()).resolves.toEqual([]);
  });
});

describe("IndexedDbAdapter request wrapper", () => {
  it("resolves on success", async () => {
    const adapter = new IndexedDbAdapter();
    const fakeReq = { onsuccess: null, onerror: null, result: 42 } as unknown as IDBRequest<number>;
    const p = adapter["request"](fakeReq);
    (fakeReq.onsuccess as (() => void) | null)?.();
    await expect(p).resolves.toBe(42);
  });

  it("rejects on error", async () => {
    const adapter = new IndexedDbAdapter();
    const fakeReq = { onsuccess: null, onerror: null, error: new Error("idb down") } as unknown as IDBRequest<number>;
    const p = adapter["request"](fakeReq);
    (fakeReq.onerror as (() => void) | null)?.();
    await expect(p).rejects.toThrow("idb down");
  });
});

describe("factory selection", () => {
  it("honors explicit overrides", () => {
    expect(createStorage("memory").kind).toBe("memory");
  });

  it("falls back to memory when no platform storage exists", () => {
    const origIdb = globalThis.indexedDB;
    const origLs = globalThis.localStorage;
    // @ts-expect-error — deleting for the test scenario
    delete globalThis.indexedDB;
    // @ts-expect-error
    delete globalThis.localStorage;
    expect(createStorage().kind).toBe("memory");
    globalThis.indexedDB = origIdb;
    globalThis.localStorage = origLs;
  });
});
