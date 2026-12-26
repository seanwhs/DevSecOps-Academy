// Reader — chapter list + rendered markdown with rigor toggles, search-in-doc,
// syntax highlighting, and mastery tracking.
import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { Badge, Card, CardContent, CardHeader, CardTitle, Input, ToggleGroup } from "../components/ui";
import { loadDoc, parseMarkdown, type Block, type ContentDoc } from "../lib/content";
import { RIGOR_ORDER, RIGOR_LABELS, rigorOfSection, loadRigor, saveRigor, type Rigor } from "../lib/rigor";
import { useMastery } from "../lib/mastery-context";
import hljs from "highlight.js/lib/common";

function inline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let key = 0;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1] !== undefined) parts.push(<code key={key++}>{m[1]}</code>);
    else if (m[2] !== undefined) parts.push(<strong key={key++}>{m[2]}</strong>);
    else parts.push(<em key={key++}>{m[3]}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function CodeBlock({ code, lang }: { code: string; lang: string }) {
  const html = useMemo(() => {
    try {
      if (lang && hljs.getLanguage(lang)) return hljs.highlight(code, { language: lang }).value;
      return hljs.highlightAuto(code).value;
    } catch {
      return code.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    }
  }, [code, lang]);
  return (
    <pre tabIndex={0}>
      <code className="hljs" dangerouslySetInnerHTML={{ __html: html }} />
    </pre>
  );
}

function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <div className="reader">
      {blocks.map((b, i) => {
        switch (b.t) {
          case "h1": return <h1 key={i}>{inline(b.text)}</h1>;
          case "h2": return <h2 key={i}>{inline(b.text)}</h2>;
          case "h3": return <h3 key={i}>{inline(b.text)}</h3>;
          case "p": return <p key={i}>{inline(b.text)}</p>;
          case "ul": return <ul key={i}>{b.items.map((it, j) => <li key={j}>{inline(it)}</li>)}</ul>;
          case "ol": return <ol key={i}>{b.items.map((it, j) => <li key={j}>{inline(it)}</li>)}</ol>;
          case "code": return <CodeBlock key={i} code={b.text} lang={b.lang} />;
          case "quote": return <blockquote key={i}>{inline(b.text)}</blockquote>;
          case "table":
            return (
              <table key={i}>
                <tbody>
                  {b.rows.map((row, r) => (
                    <tr key={r}>{row.map((cell, c) => (r === 0 ? <th key={c}>{inline(cell)}</th> : <td key={c}>{inline(cell)}</td>))}</tr>
                  ))}
                </tbody>
              </table>
            );
          case "box":
            return (
              <div key={i} className={`box-${b.kind}`}>
                {b.title && <div className="box-title">{b.title}</div>}
                {b.body.map((line, j) => <p key={j}>{inline(line)}</p>)}
              </div>
            );
          case "fig":
            return (
              <figure key={i} className="my-4">
                <img src={`${import.meta.env.BASE_URL}content/charts/${b.path.split("/").pop()}`} alt={b.caption || "figure"} loading="lazy" />
                {b.caption && <figcaption className="mt-1 text-center text-xs italic text-[var(--dim)]">{b.caption}</figcaption>}
              </figure>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}

export default function Reader() {
  const { slug } = useParams();
  const [doc, setDoc] = useState<ContentDoc | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [chapterId, setChapterId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [rigor, setRigor] = useState<Record<string, Rigor | null>>(() => loadRigor());
  const mastery = useMastery();

  useEffect(() => {
    if (!slug) return;
    let alive = true;
    void loadDoc(slug)
      .then((d) => {
        if (!alive) return;
        setDoc(d);
        if (d.chapters.length > 0) setChapterId(d.chapters[0]?.id ?? null);
      })
      .catch((e: Error) => setError(e.message));
    return () => { alive = false; };
  }, [slug]);

  useEffect(() => {
    if (doc && chapterId) mastery.visit(`${doc.slug}#${chapterId}`);
    else if (doc) mastery.visit(doc.slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, chapterId]);

  const current = doc?.chapters.find((c) => c.id === chapterId) ?? null;
  const maxRigorIndex = RIGOR_ORDER.indexOf(rigor[slug ?? ""] ?? "applied");

  const filteredBlocks = useMemo(() => {
    if (!current) return [];
    const blocks = parseMarkdown(current.markdown);
    // Rigor filter: classify each section by heading text; keep sections whose
    // depth is within the selected level. h1 (chapter titles) always shown.
    const out: Block[] = [];
    let currentSectionRigor: Rigor = "applied";
    for (const b of blocks) {
      if (b.t === "h1") {
        currentSectionRigor = "applied";
        out.push(b);
        continue;
      }
      if (b.t === "h2" || b.t === "h3") {
        currentSectionRigor = rigorOfSection(b.text);
        if (RIGOR_ORDER.indexOf(currentSectionRigor) <= maxRigorIndex) out.push(b);
        continue;
      }
      if (RIGOR_ORDER.indexOf(currentSectionRigor) <= maxRigorIndex) out.push(b);
    }
    return out;
  }, [current, maxRigorIndex]);

  const chapterMatches = useMemo(() => {
    if (!doc || !query.trim()) return [];
    const q = query.trim().toLowerCase();
    return doc.chapters.filter((c) => c.markdown.toLowerCase().includes(q)).map((c) => ({ id: c.id, title: c.title }));
  }, [doc, query]);

  if (error) {
    return <p role="alert" className="text-[var(--bad)]">Could not load content: {error}</p>;
  }
  if (!doc) {
    return <p className="text-[var(--dim)]" role="status">Loading library…</p>;
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{doc.title}</h1>
          <p className="text-sm text-[var(--dim)]">{doc.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge>Draft Edition</Badge>
          <ToggleGroup
            ariaLabel="Rigor depth"
            options={RIGOR_ORDER.map((r) => ({
              value: r,
              label: RIGOR_LABELS[r],
              title: r === "applied" ? "Core text, runnable commands" : r === "analytical" ? "+ case studies, worked examples" : "+ formal treatment",
            }))}
            value={RIGOR_ORDER[Math.max(0, maxRigorIndex)]}
            onChange={(next) => {
              const nextAll = { ...rigor, [slug ?? ""]: next };
              setRigor(nextAll);
              saveRigor(nextAll);
            }}
          />
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="space-y-3">
          <Input
            placeholder="Search in this document…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search in document"
          />
          {chapterMatches.length > 0 && (
            <Card>
              <CardContent className="pt-4 text-sm">
                <div className="mb-1 font-semibold">Matches</div>
                {chapterMatches.map((m) => (
                  <button
                    key={m.id}
                    className="block w-full rounded px-2 py-1 text-left text-[var(--primary)] hover:bg-[var(--surface-2)] cursor-pointer"
                    onClick={() => setChapterId(m.id)}
                  >
                    {m.title}
                  </button>
                ))}
              </CardContent>
            </Card>
          )}
          <Card>
            <CardHeader><CardTitle className="text-sm">Contents</CardTitle></CardHeader>
            <CardContent className="max-h-[60vh] overflow-y-auto pt-0">
              {doc.chapters.map((ch) => (
                <button
                  key={ch.id}
                  onClick={() => setChapterId(ch.id)}
                  className={`block w-full rounded-md px-2 py-1.5 text-left text-sm cursor-pointer ${
                    ch.id === chapterId ? "bg-[var(--surface-2)] text-[var(--primary)] font-semibold" : "text-[var(--dim)] hover:text-[var(--text)]"
                  }`}
                >
                  {ch.title}
                </button>
              ))}
            </CardContent>
          </Card>
        </aside>

        <Card>
          <CardHeader>
            <CardTitle>{current?.title}</CardTitle>
          </CardHeader>
          <CardContent>
            {current ? (
              <Blocks blocks={filteredBlocks} />
            ) : (
              <p className="text-[var(--dim)]">Select a chapter.</p>
            )}
            <p className="mt-6 text-xs text-[var(--dim)]">
              Rigor filter: sections classified {maxRigorIndex < 1 ? "as Analytical/Deep-Dive are hidden" : "beyond your chosen depth are hidden"}.
              Persisted per document in your browser.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
