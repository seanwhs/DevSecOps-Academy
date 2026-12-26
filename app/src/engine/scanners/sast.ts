/**
 * SAST simulation — rule-based pattern matches over fixture source (tutorials/part-04).
 * Rule ids mirror Semgrep conventions. The planted flaws mirror Lab 6.
 */
import type { Finding, Rng } from "../types.js";
import { fnv1a } from "../types.js";

export interface SastRule {
  id: string;
  language: string;
  severity: Finding["severity"];
  title: string;
  detail: string;
  owasp: string;
  /** fixture snippet ids this rule fires on */
  matches: string[];
}

export const SAST_RULES: SastRule[] = [
  {
    id: "python.sql-injection.format-string",
    language: "python",
    severity: "critical",
    title: "SQL built with an f-string may interpolate untrusted input",
    detail: "Use parameterized queries (cursor.execute(sql, params)). OWASP A03:2021 - Injection.",
    owasp: "A03:2021",
    matches: ["snip-sql-fstring"],
  },
  {
    id: "js.weak-random.token",
    language: "javascript",
    severity: "high",
    title: "Math.random() used for a security token",
    detail: "Math.random() is not cryptographically secure. Use crypto.randomBytes(32) / web-crypto equivalent.",
    owasp: "A02:2021",
    matches: ["snip-weak-token"],
  },
  {
    id: "js.url.host-header",
    language: "javascript",
    severity: "high",
    title: "URL built from request header (host-header injection)",
    detail: "Never build URLs from request input. Use a server-side allowlist of configured origins.",
    owasp: "A03:2021",
    matches: ["snip-host-header"],
  },
  {
    id: "generic.missing-rate-limit.reset",
    language: "config",
    severity: "medium",
    title: "Sensitive endpoint without rate limiting",
    detail: "Reset flows are abuse targets (email bombing, token brute force). Apply the standard limiter middleware.",
    owasp: "A07:2021",
    matches: ["snip-no-ratelimit"],
  },
  {
    id: "style.console-log.left",
    language: "javascript",
    severity: "low",
    title: "console.log left in committed source",
    detail: "Style-adjacent; route to linting, not the security gate (tuning, not suppression).",
    owasp: "-",
    matches: ["snip-console-log", "snip-console-log-2", "snip-console-log-3"],
  },
  {
    id: "style.magic-number.config",
    language: "config",
    severity: "low",
    title: "Magic number in configuration",
    detail: "Style-adjacent; route to linting (framework false-positive class from the book's tuning example).",
    owasp: "-",
    matches: ["snip-magic-1", "snip-magic-2"],
  },
];

export interface Snippet {
  id: string;
  source: string;
}

/** Noise snippets — present in most scenarios; tuned-out via rule exclusions (Chapter 5). */
export const SNIPPETS: Snippet[] = [
  { id: "snip-console-log", source: "console.log('debug', payload)" },
  { id: "snip-console-log-2", source: "console.log('debug', state)" },
  { id: "snip-console-log-3", source: "console.log('debug', row)" },
  { id: "snip-magic-1", source: "const RETRY_MAX = 4" },
  { id: "snip-magic-2", source: "if (port === 8123) fallback()" },
];

/** Flaw snippets — Lab 6's planted reset-password flaws (scanner-noise scenario only). */
export const FLAW_SNIPPETS: Snippet[] = [
  { id: "snip-sql-fstring", source: "db.execute(f\"SELECT * FROM invoices WHERE id = '{inv_id}'\")" },
  { id: "snip-weak-token", source: "const token = Math.random().toString(36)" },
  { id: "snip-host-header", source: "const link = `${req.headers.host}/reset?token=${token}`" },
  { id: "snip-no-ratelimit", source: "router.post('/reset-password', handler) // no limiter" },
];

export function scanSast(rng: Rng, opts?: { extraSnippets?: string[] }): Finding[] {
  const present = new Set([...SNIPPETS.map((s) => s.id), ...(opts?.extraSnippets ?? [])]);
  const findings: Finding[] = [];
  for (const rule of SAST_RULES) {
    for (const m of rule.matches) {
      if (!present.has(m)) continue;
      findings.push({
        id: `SAST-${fnv1a(rule.id + m)}`,
        stage: "sast",
        severity: rule.severity,
        title: rule.title,
        detail: `${rule.detail} (${m})`,
        rule: rule.id,
      });
    }
  }
  if (rng.chance(0.3)) {
    findings.push({
      id: `SAST-${fnv1a("shadow-rule")}`,
      stage: "sast",
      severity: "low",
      title: "Unused import flagged by shadow rule",
      detail: "Style rule with unstable upstream matching — candidate for rule tuning.",
      rule: "style.unused-import",
    });
  }
  return findings;
}
