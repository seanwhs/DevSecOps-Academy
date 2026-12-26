/**
 * Lab fixtures (referenced by the Companion Workbook).
 * Not imported by tests — they are the specimens the labs examine.
 */
export const PLANTED_FLAWS = [
  {
    flaw: "Account enumeration",
    location: "endpoint guard",
    attack: "A 404 for unknown emails leaks which emails are registered — a user directory for credential stuffing.",
    fix: "Return 200 with a generic message for both branches; match response timing.",
    rule: "auth.enumeration.response-shape",
  },
  {
    flaw: "Weak token generation",
    location: "token minting",
    attack: "Math.random() is predictable; reset tokens can be brute-forced or anticipated.",
    fix: "crypto.randomBytes(32).toString('hex') with expiry + single-use semantics.",
    rule: "js.weak-random.token",
  },
  {
    flaw: "Host-header injection",
    location: "reset link construction",
    attack: "Crafted Host header makes the victim's reset link point at the attacker's site.",
    fix: "Build the URL from a server-side origin allowlist; never from request input.",
    rule: "js.url.host-header",
  },
  {
    flaw: "No rate limiting",
    location: "route registration",
    attack: "Email bombing and token brute force on the unauthenticated flow.",
    fix: "Apply the standard limiter middleware (one line — it already exists).",
    rule: "generic.missing-rate-limit.reset",
  },
];

/**
 * The 47-line diff the lab reviews, with the four planted flaws above.
 */
export const PITFALL_RESET_DIFF = `
// pitfall-reset-diff.ts — Lab 6 specimen (planted flaws; do NOT copy into production)
import express from "express";
import { randomBytes } from "node:crypto";

const app = express();

// [flaw 3] reset link built from the request's Host header
function buildResetLink(req: express.Request, token: string): string {
  return \`\${req.headers.host}/reset?token=\${token}\`;
}

// [flaw 2] weak token source (Math.random) — see imported randomBytes unused
function mintToken(): string {
  return Math.random().toString(36).slice(2);
}

app.post("/reset-password", express.json(), (req, res) => {
  const email = String(req.body?.email ?? "");

  // [flaw 1] enumeration: 404 leaks account existence
  const user = findUserByEmail(email);
  if (!user) return res.status(404).json({ error: "not found" });

  const token = mintToken();
  saveToken(user.id, token, { expiresInSeconds: 900 });
  sendEmail(user.email, buildResetLink(req, token));
  return res.json({ ok: true });
});

// [flaw 4] no rate limiting on an unauthenticated abuse-magnet route
app.listen(3000);

function findUserByEmail(_email: string) { return null; }
function saveToken(_id: unknown, _t: string, _o: unknown) {}
function sendEmail(_to: string, _link: string) {}
`;
