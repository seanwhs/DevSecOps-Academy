// Unit tests: quiz scoring/validation, mastery import/export, rigor toggles,
// uploader validation, markdown parser, content search.
import { describe, expect, it } from "vitest";
import { validateQuizItem, validateQuizBank, scoreQuiz, quizToCsv, type QuizItem } from "../src/lib/quiz";
import {
  emptyMastery, normalizeMastery, importMastery, exportMastery, masteryToCsv,
  recordVisit, recordCorrect,
} from "../src/lib/mastery";
import { rigorOfSection, normalizeRigor, loadRigor, saveRigor, RIGOR_ORDER } from "../src/lib/rigor";
import { validateUpload, classify, parseManifest, manifestOf, formatBytes } from "../src/lib/uploader";
import { parseMarkdown, docToSearchText, type ContentDoc } from "../src/lib/content";

const item = (over: Partial<QuizItem> = {}): QuizItem => ({
  id: "Q-1", kind: "chapter-check", topic: "t", question: "q?",
  options: ["a", "b"], answerIndex: 1, rationale: "because", difficulty: "easy", ...over,
});

describe("quiz bank validation", () => {
  it("accepts a valid item", () => {
    expect(validateQuizItem(item())).toEqual([]);
  });

  it("rejects missing rationale (audit gate: every item explains its answer)", () => {
    const errs = validateQuizItem(item({ rationale: "" }));
    expect(errs.join(" ")).toMatch(/rationale/);
  });

  it("rejects out-of-range answerIndex", () => {
    expect(validateQuizItem(item({ answerIndex: 5 })).join(" ")).toMatch(/answerIndex/);
  });

  it("bank check catches duplicate ids", () => {
    const check = validateQuizBank({ version: "1", items: [item(), item()] });
    expect(check.ok).toBe(false);
    expect(check.errors.join(" ")).toMatch(/duplicate/);
  });

  it("scoring counts correct answers and explains each", () => {
    const items = [item({ id: "A", answerIndex: 0 }), item({ id: "B", answerIndex: 1 })];
    const r = scoreQuiz(items, { answers: { A: 0, B: 0 } });
    expect(r.correct).toBe(1);
    expect(r.pct).toBe(50);
    expect(r.scored[1]?.correct).toBe(false);
  });

  it("CSV export includes answer and rationale columns", () => {
    const csv = quizToCsv([item()]);
    expect(csv).toContain("rationale");
    expect(csv).toContain("because");
  });
});

describe("mastery tracker", () => {
  it("records visits/correct answers immutably", () => {
    let s = emptyMastery();
    s = recordVisit(s, "main-book#ch00-orientation");
    s = recordVisit(s, "main-book#ch00-orientation"); // idempotent
    s = recordCorrect(s, "Q-CH1-001");
    expect(s.visited).toEqual(["main-book#ch00-orientation"]);
    expect(s.selfCheckCorrect).toEqual(["Q-CH1-001"]);
  });

  it("normalizes malformed imports", () => {
    expect(normalizeMastery({ visited: "nope", labCompleted: [1, "ok"], selfCheckCorrect: [], updatedAt: "x" })).toBeNull();
    expect(normalizeMastery({ visited: [1, "ok"], labCompleted: [], selfCheckCorrect: [], updatedAt: "x" })).toEqual({
      visited: ["ok"], labCompleted: [], selfCheckCorrect: [], updatedAt: "x",
    });
    expect(normalizeMastery(null)).toBeNull();
  });

  it("import validates before applying", () => {
    expect(importMastery("not json").ok).toBe(false);
    expect(importMastery(JSON.stringify({ visited: ["x"], labCompleted: [], selfCheckCorrect: [], updatedAt: "t" })).ok).toBe(true);
    expect(importMastery(JSON.stringify({ foo: 1 })).ok).toBe(false);
  });

  it("export → import round-trip preserves state", () => {
    let s = emptyMastery();
    s = recordVisit(s, "workbook#lab-3");
    s = recordCorrect(s, "Q-1");
    const restored = importMastery(exportMastery(s));
    expect(restored.ok && restored.state.visited).toEqual(["workbook#lab-3"]);
    expect(masteryToCsv(s)).toContain('"visited","workbook#lab-3"');
  });
});

describe("rigor toggles", () => {
  it("classifies section headings into rigor layers", () => {
    expect(rigorOfSection("1.1 From Ritual to Assembly Line")).toBe("applied");
    expect(rigorOfSection("0.7 A Worked Example: One Commit Through the Whole Machine")).toBe("analytical");
    expect(rigorOfSection("0.8 Common Misconceptions, Corrected Early")).toBe("analytical");
    expect(rigorOfSection("1.8 Deep-Dive: Little's Law")).toBe("deep-dive");
    expect(rigorOfSection("Case Study: The Stale Approval Incident")).toBe("analytical");
  });

  it("persists and reloads toggles (localStorage round-trip)", () => {
    saveRigor({ "main-book": "deep-dive" });
    expect(loadRigor()).toEqual({ "main-book": "deep-dive" });
    saveRigor({ "main-book": "bogus" as never });
    expect(loadRigor()).toEqual({});
  });

  it("normalizes and orders rigor values", () => {
    expect(normalizeRigor("analytical")).toBe("analytical");
    expect(normalizeRigor("nope")).toBeNull();
    expect(RIGOR_ORDER).toEqual(["applied", "analytical", "deep-dive"]);
  });
});

describe("uploader validation", () => {
  it("rejects empty, oversized, and unsafe names", () => {
    expect(validateUpload({ name: "a.pdf", type: "application/pdf", size: 0 }).ok).toBe(false);
    expect(validateUpload({ name: "a.pdf", type: "application/pdf", size: 300 * 1024 * 1024 }).ok).toBe(false);
    expect(validateUpload({ name: "../evil", type: "", size: 10 }).ok).toBe(false);
    expect(validateUpload({ name: "ok.pdf", type: "application/pdf", size: 1000 }).ok).toBe(true);
  });

  it("classifies kinds", () => {
    expect(classify("slides.pptx", "application/vnd.openxmlformats-officedocument.presentationml.presentation")).toBe("slides");
    expect(classify("clip.mp4", "video/mp4")).toBe("video");
    expect(classify("notes.md", "text/markdown")).toBe("document");
    expect(classify("hero.png", "image/png")).toBe("image");
    expect(classify("story.txt", "text/plain")).toBe("document");
    expect(classify("mystery.bin", "application/octet-stream")).toBe("other");
  });

  it("manifest export/import round-trips and rejects junk", () => {
    const it1 = { id: "1", name: "a", mime: "text/plain", size: 3, kind: "document" as const, addedAt: "t", blob: new Blob(["abc"]) };
    const m = manifestOf([it1]);
    expect(m.entries[0]?.name).toBe("a");
    expect("blob" in (m.entries[0] as unknown as Record<string, unknown>)).toBe(false);
    expect(parseManifest(JSON.stringify(m)).ok).toBe(true);
    expect(parseManifest("{ nope").ok).toBe(false);
    expect(parseManifest(JSON.stringify({ entries: [{ id: "x" }] })).ok).toBe(false);
  });

  it("formats sizes", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2048)).toBe("2.0 KB");
    expect(formatBytes(5 * 1048576)).toBe("5.0 MB");
  });
});

describe("markdown mini-parser", () => {
  it("parses the constrained dialect", () => {
    const blocks = parseMarkdown([
      "# Chapter",
      "Para with `code` and **bold**.",
      "- bullet one",
      "- bullet two",
      "```ts",
      "const x = 1;",
      "```",
      "| a | b |",
      "| --- | --- |",
      "| 1 | 2 |",
      ":::concept Key Concept",
      "Body line.",
      ":::",
      ":::figure charts/x.png",
      "Caption here.",
      ":::",
    ].join("\n"));
    const kinds = blocks.map((b) => b.t);
    expect(kinds).toEqual(["h1", "p", "ul", "code", "table", "box", "fig"]);
    const box = blocks.find((b) => b.t === "box") as { kind: string; title: string | null };
    expect(box.kind).toBe("concept");
    expect(box.title).toBe("Key Concept");
    expect(blocks.at(-1)).toEqual({ t: "fig", path: "charts/x.png", caption: "Caption here." });
  });

  it("search text extraction finds terms across chapters", () => {
    const doc: ContentDoc = {
      slug: "x", kind: "book", title: "X", description: "",
      chapters: [{ id: "c1", title: "Canary gates", markdown: "settlement delta threshold rollback" }],
    };
    const hits = docToSearchText(doc).filter((c) => c.text.includes("canary"));
    expect(hits.length).toBe(0); // chapter body doesn't contain 'canary' — title-only docs skip
    const doc2: ContentDoc = { ...doc, chapters: [{ id: "c2", title: "T", markdown: "the canary gate fires" }] };
    expect(docToSearchText(doc2).some((c) => c.text.includes("canary"))).toBe(true);
  });
});
