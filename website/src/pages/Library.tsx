// Library — content list with search and kind filters.
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Badge, Card, CardContent, CardHeader, CardTitle, Input, Select } from "../components/ui";
import { CONTENT_DOCS, loadDoc, docToSearchText, type ContentDoc } from "../lib/content";

const KINDS = ["all", "book", "workbook", "tutorial", "guide"] as const;

export default function Library() {
  const [docs, setDocs] = useState<Record<string, ContentDoc>>({});
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<(typeof KINDS)[number]>("all");

  useEffect(() => {
    let alive = true;
    void Promise.all(CONTENT_DOCS.map(async (d) => [d.slug, await loadDoc(d.slug)] as const)).then((pairs) => {
      if (alive) setDocs(Object.fromEntries(pairs));
    });
    return () => { alive = false; };
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CONTENT_DOCS.filter((meta) => {
      if (kind !== "all" && meta.kind !== kind) return false;
      if (!q) return true;
      const doc = docs[meta.slug];
      if (!doc) return true; // still loading — keep visible
      return docToSearchText(doc).some((ch) => ch.text.includes(q)) || meta.title.toLowerCase().includes(q);
    });
  }, [docs, kind, query]);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Library</h1>
        <p className="text-[var(--dim)]">Search the full corpus; filter by material kind.</p>
      </header>

      <div className="flex flex-wrap gap-3">
        <Input
          placeholder="Search chapters and parts… (e.g. canary, SBOM, burn rate)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search content"
          className="max-w-md"
        />
        <Select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)} aria-label="Filter by kind">
          {KINDS.map((k) => (
            <option key={k} value={k}>{k === "all" ? "All kinds" : k}</option>
          ))}
        </Select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {filtered.map((meta) => {
          const doc = docs[meta.slug];
          return (
            <Link key={meta.slug} to={`/library/${meta.slug}`} className="group">
              <Card className="h-full transition-colors group-hover:border-[var(--primary)]">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{meta.title}</CardTitle>
                    <Badge>{meta.kind}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-[var(--dim)]">{meta.description}</p>
                  {doc && (
                    <p className="mt-2 text-xs text-[var(--dim)]">
                      {doc.chapters.length} chapters ·{" "}
                      {doc.chapters.reduce((acc, c) => acc + c.markdown.split(/\s+/).length, 0).toLocaleString()} words
                    </p>
                  )}
                </CardContent>
              </Card>
            </Link>
          );
        })}
        {filtered.length === 0 && (
          <p className="text-[var(--dim)]">No material matches “{query}”. Try “pipeline”, “secrets”, or “SLO”.</p>
        )}
      </div>
    </div>
  );
}
