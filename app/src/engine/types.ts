/**
 * PipelineForge — a deterministic DevSecOps pipeline simulator.
 * License: MIT (DevSecOps Academy ecosystem).
 *
 * Engine types: stages, findings, artifacts, policies, runs.
 * Pure logic only — no platform I/O. See tutorials/part-01.
 */

export type Severity = "info" | "low" | "medium" | "high" | "critical";
export type StageKind =
  | "build" | "test" | "sast" | "sca" | "secrets"
  | "image-scan" | "sbom" | "deploy" | "monitor";

export type StageStatus = "passed" | "blocked" | "failed";
export type Verdict = "passed" | "blocked" | "failed";

export interface Artifact {
  name: string;
  digest: string;
  bytes: number;
}

export interface Finding {
  id: string;
  stage: StageKind;
  severity: Severity;
  title: string;
  detail: string;
  /** Whether the vulnerable path is actually exercised (SCA enrichment). */
  reachable?: boolean;
  /** Verified-active credential (secrets scanner). */
  verified?: boolean;
  rule?: string;
  suppressed?: boolean;
}

export interface StageResult {
  stage: StageKind;
  status: StageStatus;
  durationMs: number;
  artifacts: Artifact[];
  findings: Finding[];
  /** Human-readable trace for `explain` output. */
  trace: string[];
}

export interface PipelineRun {
  scenario: string;
  seed: number;
  effectiveSeed: number;
  policy: string;
  verdict: Verdict;
  stages: StageResult[];
  startedAt: string;
  summary: {
    totalDurationMs: number;
    findingsBySeverity: Record<Severity, number>;
    blockingFindingId: string | null;
  };
}

// ── Seeded RNG (mulberry32) — tutorials/part-03 ──────────────────────
export interface Rng {
  next(): number;
  chance(p: number): boolean;
  pick<T>(items: readonly T[]): T;
  gauss(mean: number, sd: number): number;
}

export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  const next = (): number => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = (mean: number, sd: number): number => {
    const u1 = 1 - next();
    const u2 = next();
    return mean + sd * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };
  return {
    next,
    chance: (p: number) => next() < p,
    pick: <T>(items: readonly T[]): T => items[Math.floor(next() * items.length) % items.length] as T,
    gauss,
  };
}

// ── Deterministic digest (FNV-1a) — tutorials/part-01 ────────────────
export function fnv1a(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}
