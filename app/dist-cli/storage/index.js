// ── In-memory (CLI, tests) ────────────────────────────────────────────
export class MemoryAdapter {
    kind = "memory";
    runs = [];
    async saveRun(run) {
        this.runs = [run, ...this.runs].slice(0, 200);
    }
    async listRuns(limit) {
        return this.runs.slice(0, limit ?? this.runs.length);
    }
    async clear() {
        this.runs = [];
    }
}
// ── localStorage (light persistence, private-mode-safe) ──────────────
const LS_KEY = "pipelineforge.runs";
export class LocalStorageAdapter {
    kind = "local";
    store;
    constructor(store) {
        this.store = store;
    }
    read() {
        try {
            const raw = this.store.getItem(LS_KEY);
            return raw ? JSON.parse(raw) : [];
        }
        catch {
            return [];
        }
    }
    write(runs) {
        try {
            this.store.setItem(LS_KEY, JSON.stringify(runs));
        }
        catch {
            // quota exceeded / private mode — degrade silently; callers re-check via listRuns
        }
    }
    async saveRun(run) {
        this.write([run, ...this.read()].slice(0, 200));
    }
    async listRuns(limit) {
        return this.read().slice(0, limit ?? undefined);
    }
    async clear() {
        this.store.removeItem(LS_KEY);
    }
}
// ── IndexedDB (browser sandbox) ──────────────────────────────────────
const DB_NAME = "pipelineforge";
const STORE = "runs";
/** Extracted for testability: creating the object store (schema v1). */
export function applySchemaUpgrade(db) {
    if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "startedAt" });
    }
}
function openDb() {
    return new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => applySchemaUpgrade(req.result);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
    });
}
export class IndexedDbAdapter {
    kind = "idb";
    async tx(mode) {
        const db = await openDb();
        return db.transaction(STORE, mode).objectStore(STORE);
    }
    request(req) {
        return new Promise((resolve, reject) => {
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
    }
    async saveRun(run) {
        const store = await this.tx("readwrite");
        await this.request(store.put(run));
    }
    async listRuns(limit) {
        const store = await this.tx("readonly");
        const all = (await this.request(store.getAll()));
        all.sort((a, b) => b.startedAt.localeCompare(a.startedAt));
        return limit === undefined ? all : all.slice(0, limit);
    }
    async clear() {
        const store = await this.tx("readwrite");
        await this.request(store.clear());
    }
}
/** Feature-detected selection with explicit override for tests. */
export function createStorage(preferred) {
    if (preferred === "memory")
        return new MemoryAdapter();
    if (preferred === "local") {
        if (typeof localStorage !== "undefined")
            return new LocalStorageAdapter(localStorage);
        return new MemoryAdapter();
    }
    if (preferred === "idb") {
        if (typeof indexedDB !== "undefined")
            return new IndexedDbAdapter();
        if (typeof localStorage !== "undefined")
            return new LocalStorageAdapter(localStorage);
        return new MemoryAdapter();
    }
    if (typeof indexedDB !== "undefined")
        return new IndexedDbAdapter();
    if (typeof localStorage !== "undefined")
        return new LocalStorageAdapter(localStorage);
    return new MemoryAdapter();
}
