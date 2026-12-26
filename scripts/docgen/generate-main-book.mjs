// generate-main-book.mjs — builds books/main-book.docx from books/src/*.md
// License: MIT (DevSecOps Academy ecosystem).
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  parseMarkdown, makeDoc, tocBlock, buildCoverR1, writeDoc, heading, bodyPara, P,
} from "./md2docx.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(HERE, "../../books/src");
const OUT = path.resolve(HERE, "../../books/main-book.docx");

const read = f => fs.readFileSync(path.join(SRC, f), "utf-8");

// ── Front matter ──────────────────────────────────────────────────────
const front = [];
front.push(...tocBlock("Table of Contents"));
front.push(...parseMarkdown(read("00-front.md")).children);

// ── Body: chapters + addenda, then appendices ────────────────────────
const chapterFiles = fs.readdirSync(SRC).filter(f => /^ch\d{2}-.*\.md$/.test(f)).sort();
const body = [];
for (const f of chapterFiles) {
  const num = f.slice(2, 4);
  const main = parseMarkdown(read(f));
  const addFile = `add-ch${num}.md`;
  const add = fs.existsSync(path.join(SRC, addFile)) ? parseMarkdown(read(addFile)) : null;
  body.push(...main.children);
  if (add) body.push(...add.children);
}
body.push(...parseMarkdown(read("99-appendix.md")).children);

// ── Cover ─────────────────────────────────────────────────────────────
const cover = buildCoverR1({
  title: "DevSecOps Foundations & Practice",
  subtitle: "Building Secure, High-Velocity Delivery Pipelines",
  englishLabel: "DEVSECOPS ACADEMY",
  metaLines: [
    "Sean Wong — Author",
    "Draft Edition · For training and self-study",
    "Companion workbook, tutorials, and learning portal included",
    "MIT (code) · CC BY-SA 4.0 (text and figures)",
  ],
  footerLeft: "DevSecOps Academy",
  footerRight: "Draft Edition · 2026",
  palette: P.cover,
});

// ── Assemble ──────────────────────────────────────────────────────────
const allNumbering = [
  ...parseMarkdown(read("00-front.md")).numberingConfigs,
  ...chapterFiles.flatMap(f => parseMarkdown(read(f)).numberingConfigs),
  ...parseMarkdown(read("99-appendix.md")).numberingConfigs,
];
// de-duplicate reference names (parseMarkdown generates num-1.. per call)
const numberingConfigs = [...new Set(allNumbering)];

const doc = makeDoc({
  cover,
  frontChildren: front,
  bodyChildren: body,
  headerText: "DevSecOps Foundations & Practice — Draft Edition",
  numberingConfigs,
});

await writeDoc(doc, OUT);
