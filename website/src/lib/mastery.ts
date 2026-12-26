// Mastery tracker — localStorage persistence with export/import (portal §6).
export interface MasteryState {
  visited: string[];            // content ids the learner opened
  labCompleted: string[];       // lab/checkpoint ids marked done
  selfCheckCorrect: string[];   // quiz item ids answered correctly
  updatedAt: string;            // ISO timestamp of the last write
}

const KEY = "devsecops-academy.mastery";

export function emptyMastery(): MasteryState {
  return { visited: [], labCompleted: [], selfCheckCorrect: [], updatedAt: new Date().toISOString() };
}

export function loadMastery(): MasteryState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyMastery();
    return normalizeMastery(JSON.parse(raw) as unknown) ?? emptyMastery();
  } catch {
    return emptyMastery();
  }
}

/** Validating normalizer — the same shape the import path requires. */
export function normalizeMastery(value: unknown): MasteryState | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  const strArr = (x: unknown): string[] =>
    Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : [];
  // A mastery export must carry at least the visited array — otherwise it is
  // not an export shape (import path reports an error instead of clearing data).
  if (!Array.isArray(v.visited)) return null;
  return {
    visited: strArr(v.visited),
    labCompleted: strArr(v.labCompleted),
    selfCheckCorrect: strArr(v.selfCheckCorrect),
    updatedAt: typeof v.updatedAt === "string" ? v.updatedAt : new Date().toISOString(),
  };
}

export function saveMastery(state: MasteryState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...state, updatedAt: new Date().toISOString() }));
  } catch {
    /* private mode */
  }
}

export function recordVisit(state: MasteryState, id: string): MasteryState {
  if (state.visited.includes(id)) return state;
  const next = { ...state, visited: [...state.visited, id] };
  saveMastery(next);
  return next;
}

export function recordCorrect(state: MasteryState, itemId: string): MasteryState {
  if (state.selfCheckCorrect.includes(itemId)) return state;
  const next = { ...state, selfCheckCorrect: [...state.selfCheckCorrect, itemId] };
  saveMastery(next);
  return next;
}

export function recordLab(state: MasteryState, id: string): MasteryState {
  if (state.labCompleted.includes(id)) return state;
  const next = { ...state, labCompleted: [...state.labCompleted, id] };
  saveMastery(next);
  return next;
}

export function exportMastery(state: MasteryState): string {
  return JSON.stringify({ ...state, updatedAt: new Date().toISOString() }, null, 2);
}

/** Import result: replaced state, or an error message (validation before apply). */
export function importMastery(json: string): { ok: true; state: MasteryState } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(json);
    const state = normalizeMastery(parsed);
    if (!state) return { ok: false, error: "Not a mastery tracker export (expected visited/labCompleted/selfCheckCorrect arrays)." };
    return { ok: true, state };
  } catch (e) {
    return { ok: false, error: `Invalid JSON: ${(e as Error).message}` };
  }
}

export function masteryToCsv(state: MasteryState): string {
  const rows: string[][] = [];
  rows.push(["kind", "id"]);
  for (const id of state.visited) rows.push(["visited", id]);
  for (const id of state.labCompleted) rows.push(["lab-completed", id]);
  for (const id of state.selfCheckCorrect) rows.push(["self-check-correct", id]);
  rows.push(["updated-at", state.updatedAt]);
  return rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
}
