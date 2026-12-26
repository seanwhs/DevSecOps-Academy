/**
 * Storage adapters (tutorials/part-06): in-memory, localStorage, IndexedDB.
 * One interface, selected by feature detection; deterministic teardown via clear().
 */
import type { PipelineRun } from "../engine/types.js";

export interface StorageAdapter {
  readonly kind: "memory" | "local" | "idb";
  saveRun(run: PipelineRun): Promise<void>;
  listRuns(limit?: number): Promise<PipelineRun[]>;
  clear(): Promise<void>;
}

// ── In-memory (CLI, tests) ────────────────────────────────────────────
export class MemoryAdapter implements StorageAdapter {
  readonly kind = "memory" as const;
  private runs: PipelineRun[] = [];
  async saveRun(run: PipelineRun): Promise<void> {
    this.runs = [run, ...this.runs].slice(0, 200);
  }
  async listRuns(limit?: number): Promise<PipelineRun[]> {
    return this.runs.slice(0, limit ?? this.runs.length);
  }
  async clear(): Promise<void> {
    this.runs = [];
  }
}

// ── localStorage (light persistence, private-mode-safe) ──────────────
const LS_KEY = "pipelineforge.runs";

export class LocalStorageAdapter implements StorageAdapter {
  readonly kind = "local" as const;
  private store: Storage;

  constructor(store: Storage) {
    this.store = store;
  }

  private read(): PipelineRun[] {
    try {
      const raw = this.store.getItem(LS_KEY);
      return raw ? (JSON.parse(raw) as PipelineRun[]) : [];
    } catch {
      return [];
    }
  }

  private write(runs: PipelineRun[]): void {
    try {
      this.store.setItem(LS_KEY, JSON.stringify(runs));
    } catch {
      // quota exceeded / private mode — degrade silently; callers re-check via listRuns
    }
  }

  async saveRun(run: PipelineRun): Promise<void> {
    this.write([run, ...this.read()].slice(0, 200));
  }
  async listRuns(limit?: number): Promise<PipelineRun[]> {
    return this.read().slice(0, limit ?? undefined);
  }
  async clear(): Promise<void> {
    this.store.removeItem(LS_KEY);
  }
}

// ── IndexedDB (browser sandbox) ──────────────────────────────────────
const DB_NAME = "pipelineforge";
const STORE = "runs";

/** Extracted for testability: creating the object store (schema v1). */
export function applySchemaUpgrade(db: IDBDatabase): void {
  if (!db.objectStoreNames.contains(STORE)) {
    db.createObjectStore(STORE, { keyPath: "startedAt" });
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = globalThis.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => applySchemaUpgrade(req.result);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export class IndexedDbAdapter implements StorageAdapter {
  readonly kind = "idb" as const;

  private async tx(mode: IDBTransactionMode): Promise<IDBObjectStore> {
    const db = await openDb();
    return db.transaction(STORE, mode).objectStore(STORE);
  }

  private request<T>(req: IDBRequest<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async saveRun(run: PipelineRun): Promise<void> {
    const store = await this.tx("readwrite");
    await this.request(store.put(run));
  }

  async listRuns(limit?: number): Promise<PipelineRun[]> {
    const store = await this.tx("readonly");
    const all = (await this.request(store.getAll())) as PipelineRun[];
    all.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
    return limit === undefined ? all : all.slice(0, limit);
  }

  async clear(): Promise<void> {
    const store = await this.tx("readwrite");
    await this.request(store.clear());
  }
}

/** Feature-detected selection with explicit override for tests. */
export function createStorage(preferred?: "memory" | "local" | "idb"): StorageAdapter {
  if (preferred === "memory") return new MemoryAdapter();
  if (preferred === "local") {
    if (typeof localStorage !== "undefined") return new LocalStorageAdapter(localStorage);
    return new MemoryAdapter();
  }
  if (preferred === "idb") {
    if (typeof globalThis.indexedDB !== "undefined") return new IndexedDbAdapter();
    if (typeof localStorage !== "undefined") return new LocalStorageAdapter(localStorage);
    return new MemoryAdapter();
  }
  if (typeof globalThis.indexedDB !== "undefined") return new IndexedDbAdapter();
  if (typeof localStorage !== "undefined") return new LocalStorageAdapter(localStorage);
  return new MemoryAdapter();
}
