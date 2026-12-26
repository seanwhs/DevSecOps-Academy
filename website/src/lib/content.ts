// Content library — fetches generated JSON from public/content and parses markdown.
export interface ContentDoc {
  slug: string;
  kind: "book" | "workbook" | "tutorial" | "guide";
  title: string;
  description: string;
  /** Ordered chapters/parts: raw markdown rendered by the mini parser. */
  chapters: { id: string; title: string; markdown: string }[];
}

const CACHE = new Map<string, ContentDoc>();

export const CONTENT_DOCS: { slug: string; kind: ContentDoc["kind"]; title: string; description: string; file: string }[] = [
  { slug: "main-book", kind: "book", title: "Main Book", description: "DevSecOps Foundations & Practice — the complete, unabridged text", file: "main-book.json" },
  { slug: "workbook", kind: "workbook", title: "Companion Workbook", description: "Labs, pitfall traps, worksheets, and full answer keys", file: "workbook.json" },
  { slug: "tutorials", kind: "tutorial", title: "Tutorial Series", description: "Build PipelineForge step by step: Target → Concept → Implementation → Verification", file: "tutorials.json" },
  { slug: "student-guide", kind: "guide", title: "Student Guide", description: "Weekly prep, summaries, checkpoints, glossary, action plan", file: "student-guide.json" },
];

export async function loadDoc(slug: string): Promise<ContentDoc> {
  const cached = CACHE.get(slug);
  if (cached) return cached;
  const meta = CONTENT_DOCS.find((d) => d.slug === slug);
  if (!meta) throw new Error(`Unknown content: ${slug}`);
  const base = import.meta.env.BASE_URL ?? "/";
  const res = await fetch(`${base}content/${meta.file}`);
  if (!res.ok) throw new Error(`Failed to load ${meta.file}`);
  const doc = (await res.json()) as ContentDoc;
  CACHE.set(slug, doc);
  return doc;
}

// ── Mini markdown parser (client twin of scripts/docgen/md2docx.mjs) ──
export type Block =
  | { t: "h1" | "h2" | "h3"; text: string }
  | { t: "p"; text: string }
  | { t: "ul"; items: string[] }
  | { t: "ol"; items: string[] }
  | { t: "code"; lang: string; text: string }
  | { t: "table"; rows: string[][] }
  | { t: "quote"; text: string }
  | { t: "box"; kind: "frame" | "concept" | "pitfall"; title: string | null; body: string[] }
  | { t: "fig"; path: string; caption: string };

export function parseMarkdown(md: string): Block[] {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  let para: string[] = [];
  let list: { kind: "ul" | "ol"; items: string[] } | null = null;

  const flushPara = () => { if (para.length) { blocks.push({ t: "p", text: para.join(" ") }); para = []; } };
  const flushList = () => { if (list) { blocks.push({ t: list.kind, items: list.items }); list = null; } };

  while (i < lines.length) {
    const raw = lines[i] ?? "";
    const line = raw.trim();

    if (line.startsWith("```")) {
      flushPara(); flushList();
      const lang = line.slice(3).trim();
      i += 1;
      const code: string[] = [];
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) { code.push(lines[i] ?? ""); i += 1; }
      i += 1;
      blocks.push({ t: "code", lang, text: code.join("\n") });
      continue;
    }

    if (line.startsWith(":::")) {
      flushPara(); flushList();
      const directive = line.slice(3).trim();
      const kind = directive.split(" ")[0] as "figure" | "frame" | "concept" | "pitfall";
      const title = directive.split(" ").slice(1).join(" ") || null;
      i += 1;
      const inner: string[] = [];
      while (i < lines.length && (lines[i] ?? "").trim() !== ":::") { inner.push(lines[i] ?? ""); i += 1; }
      i += 1;
      if (kind === "figure") {
        blocks.push({ t: "fig", path: inner[0]?.trim() ?? "", caption: inner.slice(1).join(" ").trim() });
      } else if (kind === "frame" || kind === "concept" || kind === "pitfall") {
        blocks.push({ t: "box", kind, title, body: inner.filter((s) => s.trim()) });
      }
      continue;
    }

    if (line.startsWith("|")) {
      flushPara(); flushList();
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("|")) {
        const cells = (lines[i] ?? "").trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-{3,}:?$/.test(c))) rows.push(cells);
        i += 1;
      }
      blocks.push({ t: "table", rows });
      continue;
    }

    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      flushPara(); flushList();
      blocks.push({ t: `h${h[1].length}` as "h1" | "h2" | "h3", text: h[2] ?? "" });
      i += 1;
      continue;
    }

    if (line.startsWith("> ")) {
      flushPara(); flushList();
      blocks.push({ t: "quote", text: line.slice(2) });
      i += 1;
      continue;
    }

    if (/^- /.test(line)) {
      flushPara();
      if (list && list.kind !== "ul") flushList();
      list = list && list.kind === "ul" ? list : { kind: "ul", items: [] };
      list.items.push(line.slice(2));
      i += 1;
      continue;
    }

    const num = line.match(/^(\d+)\.\s+(.*)$/);
    if (num) {
      flushPara();
      if (list && list.kind !== "ol") flushList();
      list = list && list.kind === "ol" ? list : { kind: "ol", items: [] };
      list.items.push(num[2] ?? "");
      i += 1;
      continue;
    }

    if (!line) { flushPara(); flushList(); i += 1; continue; }

    flushList();
    para.push(line);
    i += 1;
  }
  flushPara(); flushList();
  return blocks;
}

/** Plain-text extraction for search (blocks -> text). */
export function docToSearchText(doc: ContentDoc): { chapterId: string; title: string; text: string }[] {
  return doc.chapters.map((ch) => ({
    chapterId: ch.id,
    title: ch.title,
    text: ch.markdown.replace(/```[\s\S]*?```/g, " ").replace(/[#|>*`:-]/g, " ").replace(/\s+/g, " ").toLowerCase(),
  }));
}
