/**
 * Secrets scanner simulation — verified vs expired credentials (tutorials/part-04).
 * The book's rule: a verified finding is an emergency; rotation (not deletion) is the fix.
 */
import type { Finding, Rng } from "../types.js";
import { fnv1a } from "../types.js";

export interface PlantedSecret {
  /** stable id — the file:line-ish locator */
  id: string;
  title: string;
  detail: string;
  /** Format looks like a live provider credential and the fixture says it would verify. */
  verified: boolean;
  /** Present only in git history (already removed from the working tree). */
  historyOnly?: boolean;
  /** Obfuscation (base64/split) — still a finding: reassembly is trivial. */
  obfuscated?: boolean;
}

export const PLANTED_SECRETS: PlantedSecret[] = [
  { id: "SEC-001", title: "AWS access key format in .env.example", detail: "AKIA… pattern in a committed file. Rotate and move to a secrets manager reference.", verified: true },
  { id: "SEC-002", title: "Database URL with password in src/config.ts", detail: "postgres://user:password@host committed in source. Move to environment injection.", verified: true },
  { id: "SEC-003", title: "Base64-encoded API token in src/utils.ts", detail: "Obfuscated token (base64) — obfuscation is not protection; anything a program can reassemble, an attacker can reassemble. Rotate.", verified: true, obfuscated: true },
  { id: "SEC-004", title: "Staging PayNow API key in git history", detail: "Present only in history (commit 9f21c0a). Rotate immediately; consider history rewrite per policy — clones may retain it.", verified: true, historyOnly: true },
  { id: "SEC-005", title: "Expired sandbox token in test fixture", detail: "Format matches provider but fixture metadata says expired. Hygiene ticket, not an emergency.", verified: false },
];

export function scanSecrets(rng: Rng): Finding[] {
  const findings: Finding[] = PLANTED_SECRETS.map((s) => ({
    id: s.id,
    stage: "secrets" as const,
    severity: (s.verified ? "critical" : "medium") as Finding["severity"],
    title: s.title,
    detail: s.detail + (s.historyOnly ? " (history-only)" : ""),
    verified: s.verified,
    rule: "secret-scan",
  }));
  // Deterministic churn: occasionally flag a scan-hygiene finding (low severity)
  if (rng.chance(0.5)) {
    findings.push({
      id: `SEC-HYG-${fnv1a("hygiene")}`,
      stage: "secrets",
      severity: "low",
      title: "Secret-scan baseline has stale allowlist entries",
      detail: "Three allowlist entries reference files deleted more than 90 days ago. Prune the baseline.",
      verified: false,
      rule: "baseline-hygiene",
    });
  }
  return findings;
}

/** History scan: returns only the history-only planted findings. */
export function scanHistory(): Finding[] {
  return PLANTED_SECRETS.filter((s) => s.historyOnly).map((s) => ({
    id: `${s.id}-HIST`,
    stage: "secrets" as const,
    severity: "critical" as Finding["severity"],
    title: s.title,
    detail: s.detail,
    verified: s.verified,
    rule: "secret-scan-history",
  }));
}
