// generate-tutorials.mjs — tutorials-bundle.pdf via docx (MIT, DevSecOps Academy)
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { parseMarkdown, makeDoc, tocBlock, buildCoverR1, writeDoc, P } from "./md2docx.mjs";
const HERE = path.dirname(fileURLToPath(import.meta.url));
const TUT = path.resolve(HERE, "../../tutorials");
const files = fs.readdirSync(TUT).filter(f => f.startsWith("part-") && f.endsWith(".md")).sort();
const body = [];
const numbering = new Set();
for (const f of files) {
  const parsed = parseMarkdown(fs.readFileSync(path.join(TUT, f), "utf-8"));
  body.push(...parsed.children);
  parsed.numberingConfigs.forEach(n => numbering.add(n));
}
const cover = buildCoverR1({
  title: "PipelineForge Build Series",
  subtitle: "The Complete Tutorial Bundle — Parts 0–8",
  englishLabel: "DEVSECOPS ACADEMY · TUTORIALS",
  metaLines: ["Sean Wong — Author", "Draft Edition · Target → Concept → Implementation → Verification", "Companion: app/ source, tests, and CI workflow", "MIT (code) · CC BY-SA 4.0 (text)"],
  footerLeft: "DevSecOps Academy", footerRight: "Draft Edition · 2026",
  palette: P.cover,
});
const doc = makeDoc({ cover, frontChildren: tocBlock("Contents"), bodyChildren: body, headerText: "PipelineForge Build Series — Draft Edition", numberingConfigs: [...numbering] });
await writeDoc(doc, path.resolve(HERE, "../../tutorials/tutorials-bundle.docx"));
