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
export declare class MemoryAdapter implements StorageAdapter {
    readonly kind: "memory";
    private runs;
    saveRun(run: PipelineRun): Promise<void>;
    listRuns(limit?: number): Promise<PipelineRun[]>;
    clear(): Promise<void>;
}
export declare class LocalStorageAdapter implements StorageAdapter {
    readonly kind: "local";
    private store;
    constructor(store: Storage);
    private read;
    private write;
    saveRun(run: PipelineRun): Promise<void>;
    listRuns(limit?: number): Promise<PipelineRun[]>;
    clear(): Promise<void>;
}
/** Extracted for testability: creating the object store (schema v1). */
export declare function applySchemaUpgrade(db: IDBDatabase): void;
export declare class IndexedDbAdapter implements StorageAdapter {
    readonly kind: "idb";
    private tx;
    private request;
    saveRun(run: PipelineRun): Promise<void>;
    listRuns(limit?: number): Promise<PipelineRun[]>;
    clear(): Promise<void>;
}
/** Feature-detected selection with explicit override for tests. */
export declare function createStorage(preferred?: "memory" | "local" | "idb"): StorageAdapter;
