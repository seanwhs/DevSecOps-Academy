// Uploader library — validation + IndexedDB persistence (portal §6).
// Supports: documents (books, guides, comics), media (images, video, audio),
// slides, and stories. JSON manifest export/import with safe removal.

export const MAX_FILE_BYTES = 200 * 1024 * 1024; // 200 MB

export type UploadKind = "document" | "slides" | "image" | "video" | "audio" | "story" | "other";

export interface UploadItem {
  id: string;
  name: string;
  mime: string;
  size: number;
  kind: UploadKind;
  addedAt: string;
  /** Blob stored directly in IndexedDB. */
  blob: Blob;
}

export interface ManifestEntry {
  id: string;
  name: string;
  mime: string;
  size: number;
  kind: UploadKind;
  addedAt: string;
}

export function validateUpload(file: { name: string; type: string; size: number }): { ok: true } | { ok: false; error: string } {
  if (file.size <= 0) return { ok: false, error: "File is empty." };
  if (file.size > MAX_FILE_BYTES) return { ok: false, error: `File exceeds the 200 MB limit (${Math.round(file.size / 1048576)} MB).` };
  if (!file.name || file.name.includes("/") || file.name.includes("\\") || file.name.includes("..")) {
    return { ok: false, error: "Unsafe file name." };
  }
  return { ok: true };
}

export function classify(name: string, mime: string): UploadKind {
  const ext = name.toLowerCase().split(".").pop() ?? "";
  if (["png", "jpg", "jpeg", "gif", "webp", "svg", "avif"].includes(ext) || mime.startsWith("image/")) return "image";
  if (["mp4", "webm", "mov", "mkv"].includes(ext) || mime.startsWith("video/")) return "video";
  if (["mp3", "wav", "ogg", "m4a", "flac"].includes(ext) || mime.startsWith("audio/")) return "audio";
  if (["ppt", "pptx", "key", "odp", "slides"].includes(ext) || mime === "application/vnd.ms-powerpoint" || mime === "application/vnd.openxmlformats-officedocument.presentationml.presentation") return "slides";
  if (["md", "txt", "story", "fb2"].includes(ext) || mime.startsWith("text/")) return ext === "story" ? "story" : "document";
  if (["pdf", "docx", "doc", "odt", "epub", "html", "json"].includes(ext) ||
      mime === "application/pdf" || mime === "application/json") return ext === "html" || ext === "json" ? "story" : "document";
  return "other";
}

// ── IndexedDB (hand-rolled, no dependency) ───────────────────────────
const DB = "devsecops-academy-library";
const STORE = "items";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = globalThis.indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbReq<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function isIdbAvailable(): boolean {
  return typeof globalThis.indexedDB !== "undefined";
}

export async function listLibrary(): Promise<UploadItem[]> {
  if (!isIdbAvailable()) return [];
  const db = await openDb();
  const items = (await idbReq(db.transaction(STORE, "readonly").objectStore(STORE).getAll())) as UploadItem[];
  items.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
  return items;
}

export async function putLibraryItem(item: UploadItem): Promise<void> {
  const db = await openDb();
  await idbReq(db.transaction(STORE, "readwrite").objectStore(STORE).put(item));
}

export async function deleteLibraryItem(id: string): Promise<void> {
  const db = await openDb();
  await idbReq(db.transaction(STORE, "readwrite").objectStore(STORE).delete(id));
}

export async function clearLibrary(): Promise<void> {
  const db = await openDb();
  await idbReq(db.transaction(STORE, "readwrite").objectStore(STORE).clear());
}

// ── Manifest export / import (metadata only; blobs are local-only) ───
export function manifestOf(items: UploadItem[]): { version: string; exportedAt: string; entries: ManifestEntry[] } {
  return {
    version: "1.0.0",
    exportedAt: new Date().toISOString(),
    entries: items.map(({ blob: _blob, ...rest }) => rest),
  };
}

export function parseManifest(json: string): { ok: true; entries: ManifestEntry[] } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(json);
    if (typeof parsed !== "object" || parsed === null) return { ok: false, error: "Manifest is not an object." };
    const m = parsed as Record<string, unknown>;
    if (!Array.isArray(m.entries)) return { ok: false, error: "Manifest has no entries array." };
    const entries: ManifestEntry[] = [];
    for (const e of m.entries) {
      if (typeof e !== "object" || e === null) return { ok: false, error: "Manifest entry is not an object." };
      const r = e as Record<string, unknown>;
      if (typeof r.id !== "string" || typeof r.name !== "string" || typeof r.mime !== "string" || typeof r.size !== "number") {
        return { ok: false, error: "Manifest entry missing id/name/mime/size." };
      }
      entries.push({ id: r.id, name: r.name, mime: r.mime, size: r.size, kind: (r.kind as UploadKind) ?? "other", addedAt: typeof r.addedAt === "string" ? r.addedAt : "" });
    }
    return { ok: true, entries };
  } catch (e) {
    return { ok: false, error: `Invalid JSON: ${(e as Error).message}` };
  }
}

/** Safe removal: only exact, locally-known ids can be deleted. */
export async function safeRemove(id: string, known: UploadItem[]): Promise<boolean> {
  if (!known.some((i) => i.id === id)) return false;
  await deleteLibraryItem(id);
  return true;
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1048576) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1048576).toFixed(1)} MB`;
}
