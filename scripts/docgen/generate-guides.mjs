// generate-guides.mjs — builds trainer-guide.docx and student-guide.docx
// License: MIT (DevSecOps Academy ecosystem).
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  parseMarkdown, makeDoc, tocBlock, buildCoverR1, writeDoc, P,
} from "./md2docx.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TRAINING = path.resolve(HERE, "../../training");

async function build({ file, out, title, subtitle, header }) {
  const md = fs.readFileSync(path.join(TRAINING, file), "utf-8");
  const parsed = parseMarkdown(md);
  const cover = buildCoverR1({
    title,
    subtitle,
    englishLabel: "DEVSECOPS ACADEMY · TRAINING",
    metaLines: [
      "Sean Wong — Trainer and author",
      "Draft Edition · Six-week cohort program",
      "Companion: slide deck, student guide, workbook, portal",
      "MIT (code) · CC BY-SA 4.0 (text)",
    ],
    footerLeft: "DevSecOps Academy",
    footerRight: "Draft Edition · 2026",
    palette: P.cover,
  });
  const doc = makeDoc({
    cover,
    frontChildren: tocBlock("Contents", { trailingPageBreak: false }),
    bodyChildren: parsed.children,
    headerText: header,
    numberingConfigs: [...new Set(parsed.numberingConfigs)],
  });
  await writeDoc(doc, path.join(TRAINING, out));
}

await build({
  file: "trainer-guide.md",
  out: "trainer-guide.docx",
  title: "DevSecOps Foundations & Practice — Trainer Guide",
  subtitle: "Timetable, Facilitation Cues, Demo Scripts, and Rubrics",
  header: "Trainer Guide — Draft Edition",
});
await build({
  file: "student-guide.md",
  out: "student-guide.docx",
  title: "DevSecOps Foundations & Practice — Student Guide",
  subtitle: "Preparation, Weekly Summaries, Checkpoints, and Action Plan",
  header: "Student Guide — Draft Edition",
});
