#!/usr/bin/env node
/**
 * audit-repo.mjs — runnable FOSS, artifact, schema, and deployment audits.
 * Exit 0 = all checks pass; exit 1 = failures (printed with ✗).
 * License: MIT (DevSecOps Academy ecosystem).
 *
 * Gates (master checklist):
 *   A-01 FOSS & License audit        LICENSE + THIRD_PARTY_NOTICES + dep coverage
 *   A-02 Artifact & hygiene audit    no node_modules, scraper debris, secrets, TODO/stubs
 *   A-03 Portal source purity        website/src is TS/TSX only
 *   A-04 Sandbox relative base       app bundle uses ./ assets, no absolute /
 *   A-05 Quiz/lab bank schema        every item has answer + rationale
 *   A-06 GH Pages fallback           dist/404.html present after build; base switch works
 *   A-07 Lockfile parity             direct deps ⊆ package-lock packages
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const results = [];

function check(id, name, fn) {
  try {
    const msgs = fn() || [];
    if (msgs.length === 0) {
      results.push({ id, name, ok: true, msgs: [] });
    } else {
      results.push({ id, name, ok: false, msgs });
    }
  } catch (e) {
    results.push({ id, name, ok: false, msgs: [`audit crashed: ${e.message}`] });
  }
}

const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf-8");
const exists = (p) => fs.existsSync(path.join(ROOT, p));

function walk(dir, filter, out = [], baseDir = dir) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (["node_modules", "dist", ".git"].includes(entry.name)) continue;
      walk(full, filter, out, baseDir);
    } else if (filter(full)) out.push(full);
  }
  return out;
}

// ── A-01 FOSS & license audit ─────────────────────────────────────────
check("A-01", "FOSS & License audit", () => {
  const msgs = [];
  if (!exists("LICENSE")) msgs.push("LICENSE missing at repository root");
  if (!exists("THIRD_PARTY_NOTICES.md")) msgs.push("THIRD_PARTY_NOTICES.md missing");
  if (!exists("website/public/content/attributions.json")) msgs.push("attributions manifest missing");
  const pkgRoots = ["app", "website"];
  const notices = exists("THIRD_PARTY_NOTICES.md") ? read("THIRD_PARTY_NOTICES.md") : "";
  for (const pkgRoot of pkgRoots) {
    const pkg = JSON.parse(read(path.join(pkgRoot, "package.json")));
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    for (const dep of deps) {
      if (!notices.includes(`### ${dep}`)) msgs.push(`${pkgRoot}: dependency '${dep}' not covered in THIRD_PARTY_NOTICES.md`);
    }
    // banned/proprietary SDK check
    const all = JSON.stringify(pkg);
    for (const banned of ["aws-sdk", "agora", "twilio", "firebase-admin"]) {
      if (all.includes(banned)) msgs.push(`disallowed dependency '${banned}' in ${pkgRoot}`);
    }
  }
  return msgs;
});

// ── A-02 Artifact & hygiene audit ─────────────────────────────────────
check("A-02", "Artifact & hygiene audit", () => {
  const msgs = [];
  const forbiddenDirs = ["hts-cache", "cdn-cgi"];
  for (const dir of forbiddenDirs) {
    if (fs.existsSync(path.join(ROOT, dir))) msgs.push(`scraper debris directory '${dir}/' present`);
  }
  for (const f of walk(ROOT, (p) => p.endsWith(".whtt") || p.endsWith("hts-log.txt"))) {
    msgs.push(`scraper debris file: ${path.relative(ROOT, f)}`);
  }
  // Scan shipped code only (not documentation, which legitimately discusses
  // these markers when describing the audit itself; not audit tooling).
  const sourceFiles = walk(ROOT, (p) => /\.(ts|tsx|mjs|py|html|css|sh)$/.test(p))
    .filter((f) => !f.includes(`${path.sep}scripts${path.sep}audit${path.sep}`) && !f.includes("fixtures"));
  for (const f of sourceFiles) {
    if (f.includes("node_modules") || f.includes(`${path.sep}dist${path.sep}`)) continue;
    const text = read(path.relative(ROOT, f));
    const rel = path.relative(ROOT, f);
    // TODO/stub markers in comment position only
    const marker = text.match(/(?:\/\/|#|\/\*|<!--)\s*(TODO|FIXME|XXX|HACK)\b/);
    if (marker) msgs.push(`${rel}: contains '${marker[1]}' marker`);
    // placeholder stubs
    if (/lorem ipsum/i.test(text)) msgs.push(`${rel}: placeholder text`);
    // obvious secrets
    if (/AKIA[0-9A-Z]{16}/.test(text)) msgs.push(`${rel}: AWS-key-shaped string`);
  }
  return msgs;
});

// ── A-03 Portal source purity (TS/TSX only) ───────────────────────────
check("A-03", "Portal source purity", () => {
  const msgs = [];
  for (const f of walk(path.join(ROOT, "website/src"), (p) => /\.(js|jsx)$/.test(p))) {
    msgs.push(`non-TS source in website/src: ${path.relative(ROOT, f)}`);
  }
  const main = read("website/src/main.tsx");
  if (!main.includes("BrowserRouter basename={import.meta.env.BASE_URL}")) {
    msgs.push("website router must use BrowserRouter with import.meta.env.BASE_URL basename");
  }
  return msgs;
});

// ── A-04 Sandbox relative base ────────────────────────────────────────
check("A-04", "Sandbox relative base", () => {
  const msgs = [];
  const appHtml = path.join(ROOT, "website/public/app/index.html");
  if (!exists("website/public/app/index.html")) {
    msgs.push("website/public/app/index.html missing — run `npm run build` in app/ first");
  } else {
    const html = read("website/public/app/index.html");
    if (html.includes('src="/') || html.includes('href="/')) msgs.push("sandbox bundle uses absolute / asset paths");
    if (!html.includes("./")) msgs.push("sandbox bundle does not use relative ./ assets");
  }
  const vite = read("app/vite.config.ts");
  if (!vite.includes('base: "./"')) msgs.push("app/vite.config.ts must set base: './'");
  return msgs;
});

// ── A-05 Quiz bank schema ─────────────────────────────────────────────
check("A-05", "Quiz/lab bank schema", () => {
  const msgs = [];
  const bankPath = "website/public/content/quiz-bank.json";
  if (!exists(bankPath)) {
    msgs.push("quiz-bank.json missing");
    return msgs;
  }
  const bank = JSON.parse(read(bankPath));
  if (!Array.isArray(bank.items) || bank.items.length === 0) msgs.push("quiz bank has no items");
  for (const item of bank.items) {
    const id = item.id ?? `#${bank.items.indexOf(item)}`;
    if (typeof item.answerIndex !== "number" || !Array.isArray(item.options) || item.answerIndex < 0 || item.answerIndex >= item.options.length) {
      msgs.push(`${id}: answer missing or out of range`);
    }
    if (typeof item.rationale !== "string" || item.rationale.trim().length < 10) {
      msgs.push(`${id}: rationale missing — every quiz item must explain its answer`);
    }
  }
  return msgs;
});

// ── A-06 GH Pages fallback (built portal) ─────────────────────────────
check("A-06", "GH Pages 404 fallback & base", () => {
  const msgs = [];
  const dist = path.join(ROOT, "website/dist");
  if (fs.existsSync(dist)) {
    if (!exists("website/dist/404.html")) msgs.push("website/dist/404.html missing (build must copy index.html → 404.html)");
    // (absolute-path check runs in CI after the VITE_BASE build; locally the
    // default-base build is legitimate, so only the 404 fallback is verified here.)
  } else {
    msgs.push("(info) website/dist not built yet — build the portal before packaging");
  }
  const wfPath = ".github/workflows/deploy-pages.yml";
  if (!exists(wfPath)) msgs.push("deploy-pages.yml missing");
  else {
    const wf = read(wfPath);
    for (const token of ["VITE_BASE", "npm ci", "deploy-pages", "npm test"]) {
      if (!wf.includes(token)) msgs.push(`workflow missing '${token}'`);
    }
  }
  return msgs;
});

// ── A-07 Lockfile parity ──────────────────────────────────────────────
check("A-07", "Lockfile parity (npm ci)", () => {
  const msgs = [];
  for (const pkgRoot of ["app", "website"]) {
    const pkg = JSON.parse(read(path.join(pkgRoot, "package.json")));
    const lockPath = path.join(ROOT, pkgRoot, "package-lock.json");
    if (!fs.existsSync(lockPath)) {
      msgs.push(`${pkgRoot}/package-lock.json missing`);
      continue;
    }
    const lock = JSON.parse(fs.readFileSync(lockPath, "utf-8"));
    const pkgs = lock.packages ?? {};
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    for (const dep of deps) {
      if (!pkgs[`node_modules/${dep}`]) msgs.push(`${pkgRoot}: '${dep}' in package.json but not in lockfile`);
    }
    if (lock.lockfileVersion < 3) msgs.push(`${pkgRoot}: lockfileVersion < 3`);
  }
  return msgs;
});

// ── Report ────────────────────────────────────────────────────────────
let failed = 0;
for (const r of results) {
  if (r.ok) {
    console.log(`✓ ${r.id} ${r.name}`);
  } else {
    failed += 1;
    console.log(`✗ ${r.id} ${r.name}`);
    for (const m of r.msgs) console.log(`    - ${m}`);
  }
}
console.log(failed === 0 ? "\nALL AUDITS PASSED" : `\n${failed} audit(s) FAILED`);
process.exit(failed === 0 ? 0 : 1);
