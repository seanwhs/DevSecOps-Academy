/**
 * Secrets-lab fixture (Lab 5): three findings in the working tree,
 * one in history only (see git log for commit 9f21c0a in the demo bundle).
 * Values are obviously-fake formats for teaching; any real credential must
 * never be committed — rotate first, then remove.
 */
export const WORKING_TREE_SECRETS = [
  { file: ".env.example", pattern: "AKIAIOSFODNN7EXAMPLE", note: "AWS key-format example — scanner flags the format; verify + rotate" },
  { file: "src/config.ts", pattern: "postgres://app:hunter2prod@db.internal:5432/payments", note: "connection string with password — move to environment injection" },
];

/** Base64 "obfuscation" — the scanner's regex misses it; the lesson is that obfuscation is not protection. */
export const OBFUSCATED_TOKEN = btoa("STAGING_API_TOKEN=pay_live_9f21c0a");

export const HISTORY_ONLY = [
  { commit: "9f21c0a", file: "src/legacy/paynow.ts", pattern: "PAYNOW_API_KEY=stg_live_7711", note: "removed from the tree in a later commit, preserved in history — rotate, then decide on rewrite" },
];
