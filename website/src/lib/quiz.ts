// Quiz problem bank — types, validation, scoring, CSV export (portal §6).
// Audit gate: every quiz item MUST have an answer and a rationale.

export type Difficulty = "easy" | "medium" | "hard";
export type QuizKind = "chapter-check" | "lab-checkpoint" | "exam";

export interface QuizItem {
  id: string;
  kind: QuizKind;
  topic: string;
  question: string;
  options: string[];
  answerIndex: number;
  rationale: string;
  difficulty: Difficulty;
}

export interface QuizBank {
  version: string;
  items: QuizItem[];
}

/** Validation used at load time AND by the repository audit script. */
export function validateQuizItem(item: unknown): string[] {
  const errors: string[] = [];
  if (typeof item !== "object" || item === null) return ["item is not an object"];
  const q = item as Record<string, unknown>;
  const str = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
  if (!str(q.id)) errors.push("id missing");
  if (!str(q.question)) errors.push("question missing");
  if (!Array.isArray(q.options) || (q.options as unknown[]).length < 2 ||
      !(q.options as unknown[]).every(str)) errors.push("options must be 2+ non-empty strings");
  if (typeof q.answerIndex !== "number" || q.answerIndex < 0 ||
      (Array.isArray(q.options) && q.answerIndex >= q.options.length)) errors.push("answerIndex out of range");
  if (!str(q.rationale)) errors.push("rationale missing — every item must explain its answer");
  if (!str(q.topic)) errors.push("topic missing");
  if (q.kind !== "chapter-check" && q.kind !== "lab-checkpoint" && q.kind !== "exam") errors.push("kind invalid");
  if (q.difficulty !== "easy" && q.difficulty !== "medium" && q.difficulty !== "hard") errors.push("difficulty invalid");
  return errors;
}

export function validateQuizBank(bank: unknown): { ok: boolean; errors: string[] } {
  if (typeof bank !== "object" || bank === null) return { ok: false, errors: ["bank is not an object"] };
  const b = bank as Record<string, unknown>;
  if (!Array.isArray(b.items)) return { ok: false, errors: ["items is not an array"] };
  const errors: string[] = [];
  const seen = new Set<string>();
  (b.items as unknown[]).forEach((item, i) => {
    for (const e of validateQuizItem(item)) errors.push(`item[${i}]: ${e}`);
    const id = (item as Record<string, unknown>).id;
    if (typeof id === "string") {
      if (seen.has(id)) errors.push(`item[${i}]: duplicate id ${id}`);
      seen.add(id);
    }
  });
  return { ok: errors.length === 0, errors };
}

export interface QuizState {
  answers: Record<string, number>;   // itemId -> chosen index
}

/** Score one submission: returns per-item correctness + explanation. */
export interface ScoredItem {
  item: QuizItem;
  chosen: number | null;
  correct: boolean;
}

export function scoreQuiz(items: QuizItem[], state: QuizState): { scored: ScoredItem[]; correct: number; total: number; pct: number } {
  const scored = items.map((item) => ({
    item,
    chosen: state.answers[item.id] ?? null,
    correct: state.answers[item.id] === item.answerIndex,
  }));
  const correct = scored.filter((s) => s.correct).length;
  const total = items.length;
  return { scored, correct, total, pct: total === 0 ? 0 : Math.round((correct / total) * 100) };
}

export function quizToCsv(items: QuizItem[]): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const rows = [["id", "kind", "topic", "difficulty", "question", "options", "answerIndex", "answer", "rationale"].join(",")];
  for (const q of items) {
    rows.push([
      esc(q.id), esc(q.kind), esc(q.topic), esc(q.difficulty), esc(q.question),
      esc(q.options.join(" | ")), String(q.answerIndex), esc(q.options[q.answerIndex] ?? ""), esc(q.rationale),
    ].join(","));
  }
  return rows.join("\n");
}
