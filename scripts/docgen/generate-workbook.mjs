// generate-workbook.mjs — builds books/companion-workbook.docx
// License: MIT (DevSecOps Academy ecosystem).
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  parseMarkdown, makeDoc, tocBlock, buildCoverR1, writeDoc, P,
} from "./md2docx.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(HERE, "../../books/src");
const OUT = path.resolve(HERE, "../../books/companion-workbook.docx");

const read = f => fs.readFileSync(path.join(SRC, f), "utf-8");

const front = [];
front.push(...tocBlock("Contents"));
front.push(...parseMarkdown(read("wb-front.md")).children);

const body = [
  ...parseMarkdown(read("wb-labs.md")).children,
  ...parseMarkdown(read("wb-answers.md")).children,
];

const cover = buildCoverR1({
  title: "DevSecOps Companion Workbook",
  subtitle: "Labs, Pitfall Traps, Worksheets, and Complete Answer Keys",
  englishLabel: "DEVSECOPS ACADEMY",
  metaLines: [
    "Sean Wong — Author",
    "Draft Edition · Companion to the main book",
    "Works with the PipelineForge simulator and learning portal",
    "MIT (code) · CC BY-SA 4.0 (text and figures)",
  ],
  footerLeft: "DevSecOps Academy",
  footerRight: "Draft Edition · 2026",
  palette: P.cover,
});

const numberingConfigs = [
  ...new Set([
    ...parseMarkdown(read("wb-front.md")).numberingConfigs,
    ...parseMarkdown(read("wb-labs.md")).numberingConfigs,
    ...parseMarkdown(read("wb-answers.md")).numberingConfigs,
  ]),
];

const doc = makeDoc({
  cover,
  frontChildren: front,
  bodyChildren: body,
  headerText: "DevSecOps Companion Workbook — Draft Edition",
  numberingConfigs,
});

await writeDoc(doc, OUT);
