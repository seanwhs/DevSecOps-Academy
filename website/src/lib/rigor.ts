// Rigor toggles — persisted learning-depth preferences (main book §0.6).
export type Rigor = "applied" | "analytical" | "deep-dive";

export const RIGOR_ORDER: Rigor[] = ["applied", "analytical", "deep-dive"];

export const RIGOR_LABELS: Record<Rigor, string> = {
  applied: "Applied",
  analytical: "Analytical",
  "deep-dive": "Deep-Dive",
};

export function normalizeRigor(value: string | null): Rigor | null {
  if (value === "applied" || value === "analytical" || value === "deep-dive") return value;
  return null;
}

/**
 * A section qualifies when its rigor is within the selected set.
 * Sections are classified by heading text (the book's convention):
 *   "Case Study", "Worked Example", "Common Mistakes"        -> analytical
 *   "Deep-Dive"                                              -> deep-dive
 *   everything else                                          -> applied
 */
export function rigorOfSection(headingText: string): Rigor {
  const t = headingText.toLowerCase();
  if (t.includes("deep-dive")) return "deep-dive";
  if (t.includes("analytical") || t.includes("case study") ||
      t.includes("worked example") || t.includes("common mistakes") || t.includes("misconception")) {
    return "analytical";
  }
  return "applied";
}

const KEY = "devsecops-academy.rigor";

export function loadRigor(): Record<string, Rigor | null> {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    if (typeof parsed !== "object" || parsed === null) return {};
    const out: Record<string, Rigor | null> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const r = typeof v === "string" ? normalizeRigor(v) : null;
      if (r) out[k] = r;
    }
    return out;
  } catch {
    return {};
  }
}

export function saveRigor(state: Record<string, Rigor | null>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* private mode: toggles stay session-local */
  }
}
