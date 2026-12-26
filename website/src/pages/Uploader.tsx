// Uploader — drag-and-drop / file-picker library with validation, IndexedDB
// persistence, manifest export/import, and safe removal.
import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "../components/ui";
import {
  classify, clearLibrary, formatBytes, isIdbAvailable,
  listLibrary, manifestOf, parseManifest, putLibraryItem, safeRemove,
  validateUpload, type UploadItem,
} from "../lib/uploader";

export default function Uploader() {
  const [items, setItems] = useState<UploadItem[]>([]);
  const [messages, setMessages] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    if (!isIdbAvailable()) {
      setMessages(["IndexedDB is unavailable in this browser context — the library cannot persist here."]);
      return;
    }
    setItems(await listLibrary());
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files) return;
    const msgs: string[] = [];
    for (const file of Array.from(files)) {
      const check = validateUpload({ name: file.name, type: file.type, size: file.size });
      if (!check.ok) {
        msgs.push(`✗ ${file.name}: ${check.error}`);
        continue;
      }
      const item: UploadItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: file.name,
        mime: file.type || "application/octet-stream",
        size: file.size,
        kind: classify(file.name, file.type),
        addedAt: new Date().toISOString(),
        blob: file,
      };
      await putLibraryItem(item);
      msgs.push(`✓ ${file.name} (${formatBytes(file.size)}) added as ${item.kind}`);
    }
    setMessages(msgs);
    await refresh();
  }, [refresh]);

  const downloadItem = (item: UploadItem) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(item.blob);
    a.download = item.name;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const exportManifest = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(manifestOf(items), null, 2)], { type: "application/json" }));
    a.download = "library-manifest.json";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importManifest = async (file: File) => {
    const text = await file.text();
    const parsed = parseManifest(text);
    if (!parsed.ok) {
      setMessages([`✗ Manifest rejected: ${parsed.error}`]);
      return;
    }
    const known = new Set((await listLibrary()).map((i) => i.id));
    const present = parsed.entries.filter((e) => known.has(e.id)).length;
    setMessages([
      `✓ Manifest accepted: ${parsed.entries.length} entries, ${present} currently present in this browser.`,
      "Note: the manifest carries metadata only — file blobs live in the exporting device's IndexedDB.",
    ]);
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Content Uploader &amp; Library</h1>
          <p className="text-sm text-[var(--dim)]">
            Bring your own books, docs, comics, slides, videos, and stories. Validated (size/MIME/name), persisted in IndexedDB, exportable manifest, safe removal.
          </p>
        </div>
        <Badge>200 MB per file</Badge>
      </header>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); void handleFiles(e.dataTransfer.files); }}
        className={`rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          dragging ? "border-[var(--primary)] bg-[rgba(55,220,242,0.06)]" : "border-[var(--border)]"
        }`}
      >
        <p className="text-[var(--text)]">Drag &amp; drop files here</p>
        <p className="mb-4 text-sm text-[var(--dim)]">or</p>
        <input
          ref={fileInput}
          type="file"
          multiple
          className="hidden"
          aria-label="Choose files"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <Button onClick={() => fileInput.current?.click()}>Choose files</Button>
      </div>

      {messages.length > 0 && (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm" role="status">
          {messages.map((m, i) => <div key={i} className={m.startsWith("✗") ? "text-[#e36c5c]" : "text-[#52c7a5]"}>{m}</div>)}
        </div>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Library ({items.length})</CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={exportManifest}>Export manifest (JSON)</Button>
              <label className="cursor-pointer rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-semibold hover:bg-[var(--surface-2)]">
                Import manifest
                <input type="file" accept="application/json,.json" className="hidden" aria-label="Import manifest file"
                  onChange={(e) => { const f = e.target.files?.[0]; if (f) void importManifest(f); }} />
              </label>
              <Button variant="destructive" size="sm" onClick={async () => { await clearLibrary(); await refresh(); }}>
                Clear all
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {items.length === 0 ? (
            <p className="text-sm text-[var(--dim)]">Nothing yet — add your first file above.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-[var(--primary)]">
                    <th className="py-2 pr-3">Name</th><th className="py-2 pr-3">Kind</th><th className="py-2 pr-3">Size</th>
                    <th className="py-2 pr-3">Added</th><th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it) => (
                    <tr key={it.id} className="border-t border-[var(--border)]">
                      <td className="py-2 pr-3">{it.name}</td>
                      <td className="py-2 pr-3"><Badge>{it.kind}</Badge></td>
                      <td className="py-2 pr-3">{formatBytes(it.size)}</td>
                      <td className="py-2 pr-3 text-[var(--dim)]">{new Date(it.addedAt).toLocaleString()}</td>
                      <td className="py-2">
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" onClick={() => downloadItem(it)}>Download</Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={async () => { if (await safeRemove(it.id, items)) await refresh(); }}
                          >
                            Remove
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
