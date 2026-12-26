// md2docx.mjs — Shared markdown → docx-js converter for the DevSecOps Academy books.
// License: MIT (DevSecOps Academy ecosystem).
// Consumes a constrained markdown dialect:
//   # / ## / ###            headings (H1/H2/H3)
//   paragraphs              plain text (inline: **bold**, *italic*, `code`)
//   - item                  bullet list
//   1. item                 numbered list (unique reference per block)
//   | a | b |               table (with | --- | separator row)
//   ```lang                 fenced code block
//   > text                  quote paragraph
//   :::frame | :::concept T | :::pitfall T   box blocks, closed by :::
//   :::figure path/to.png   image with caption on the following line, closed by :::
import {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  ImageRun, PageBreak, Header, Footer, PageNumber, NumberFormat,
  AlignmentType, HeadingLevel, WidthType, BorderStyle, ShadingType,
  TableLayoutType, SectionType, TableOfContents, LevelFormat, VerticalAlign,
} from "docx";
import fs from "fs";
import sizeOf from "image-size";

// ── Palette: CM-2 Blue Orange (tech) ─────────────────────────────────
export const P = {
  bg: "FEFEFE", primary: "1284BA", accent: "FF862F",
  body: "000000", secondary: "606060",
  headerBg: "1284BA", headerText: "FFFFFF",
  innerLine: "D8E4EC", surface: "EDF4F9",
  cover: { bg: "0B1C2C", titleColor: "FFFFFF", subtitleColor: "B0B8C0",
           metaColor: "90989F", footerColor: "687078", accent: "37DCF2" },
  conceptBg: "EDF4F9", conceptBar: "1284BA",
  pitfallBg: "FDF1EF", pitfallBar: "B8474E",
  frameBg: "F4F8FC", frameBar: "FF862F",
  codeBg: "F4F6F8",
};

const NB = { style: BorderStyle.NONE, size: 0, color: "FFFFFF" };
const noBorders = { top: NB, bottom: NB, left: NB, right: NB };
const allNoBorders = { top: NB, bottom: NB, left: NB, right: NB,
                       insideHorizontal: NB, insideVertical: NB };

export { NB, noBorders, allNoBorders };

const BODY_FONT = { ascii: "Times New Roman", eastAsia: "Times New Roman" };
const HEAD_FONT = { ascii: "Arial", eastAsia: "Arial" };
const CODE_FONT = { ascii: "Consolas", eastAsia: "Consolas" };

// ── Inline markdown → TextRun[] ──────────────────────────────────────
export function inlineRuns(text, opts = {}) {
  const runs = [];
  const size = opts.size ?? 24;
  const font = opts.font ?? BODY_FONT;
  const color = opts.color ?? P.body;
  // token alternation: code, bold, italic
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let last = 0, m;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) runs.push(...plain(text.slice(last, m.index)));
    if (m[1] !== undefined) {
      runs.push(new TextRun({ text: m[1], size: Math.max(size - 2, 18), font: CODE_FONT, color: "1B4F72" }));
    } else if (m[2] !== undefined) {
      runs.push(new TextRun({ text: m[2], bold: true, size, font, color }));
    } else {
      runs.push(new TextRun({ text: m[3], italics: true, size, font, color }));
    }
    last = re.lastIndex;
  }
  if (last < text.length) runs.push(...plain(text.slice(last)));
  return runs;

  function plain(t) {
    if (!t) return [];
    return [new TextRun({ text: t, size, font, color, italics: opts.italics, bold: opts.bold })];
  }
}

// ── Block builders ────────────────────────────────────────────────────
export function bodyPara(text, opts = {}) {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 312, after: opts.after ?? 120 },
    keepNext: opts.keepNext,
    children: inlineRuns(text, opts),
  });
}

export function heading(text, level) {
  const conf = {
    1: { size: 30, before: 400, after: 200, hl: HeadingLevel.HEADING_1 },
    2: { size: 26, before: 300, after: 140, hl: HeadingLevel.HEADING_2 },
    3: { size: 24, before: 240, after: 100, hl: HeadingLevel.HEADING_3 },
  }[level];
  return new Paragraph({
    heading: conf.hl,
    keepNext: true,
    spacing: { before: conf.before, after: conf.after, line: 312 },
    children: [new TextRun({ text, bold: true, size: conf.size, font: HEAD_FONT, color: P.primary })],
  });
}

export function quotePara(text) {
  return new Paragraph({
    indent: { left: 480, right: 240 },
    spacing: { line: 312, after: 120 },
    border: { left: { style: BorderStyle.SINGLE, size: 6, color: P.accent, space: 12 } },
    children: inlineRuns(text, { italics: true, color: "404040" }),
  });
}

// Code block: shaded monospace paragraphs (cross-engine safe)
export function codeBlock(lines) {
  const paras = [];
  lines.forEach((line, i) => {
    paras.push(new Paragraph({
      shading: { type: ShadingType.CLEAR, fill: P.codeBg },
      indent: { left: 240, right: 240 },
      spacing: {
        line: 264, lineRule: "atLeast",
        before: i === 0 ? 120 : 0,
        after: i === lines.length - 1 ? 120 : 0,
      },
      children: [new TextRun({
        text: line.length ? line : " ",
        size: 18, font: CODE_FONT, color: "24313A",
      })],
    }));
  });
  return paras;
}

// Data table: Horizontal-Only business style
let tableCount = 0;
export function dataTable(rows) {
  tableCount += 1;
  const nCols = rows[0].length;
  const pct = Math.floor(100 / nCols);
  const headerRow = new TableRow({
    tableHeader: true, cantSplit: true,
    children: rows[0].map(text => new TableCell({
      width: { size: pct, type: WidthType.PERCENTAGE },
      shading: { type: ShadingType.CLEAR, fill: P.headerBg },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      verticalAlign: VerticalAlign.CENTER,
      children: [new Paragraph({
        spacing: { line: 276 },
        children: [new TextRun({ text, bold: true, size: 21, color: P.headerText, font: HEAD_FONT })],
      })],
    })),
  });
  const dataRows = rows.slice(1).map((cells, ri) => new TableRow({
    cantSplit: true,
    children: cells.map(text => new TableCell({
      width: { size: pct, type: WidthType.PERCENTAGE },
      shading: ri % 2 === 1 ? { type: ShadingType.CLEAR, fill: P.surface } : undefined,
      margins: { top: 60, bottom: 60, left: 120, right: 120 },
      children: [new Paragraph({
        spacing: { line: 276 },
        children: inlineRuns(text, { size: 21 }),
      })],
    })),
  }));
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: {
      top: { style: BorderStyle.SINGLE, size: 2, color: P.primary },
      bottom: { style: BorderStyle.SINGLE, size: 2, color: P.primary },
      left: NB, right: NB,
      insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: P.innerLine },
      insideVertical: NB,
    },
    rows: [headerRow, ...dataRows],
  });
}

// Callout boxes: frame (four questions), concept, pitfall
export function calloutBox(kind, title, paragraphs) {
  const conf = {
    frame:   { bg: P.frameBg,   bar: P.frameBar,   label: title },
    concept: { bg: P.conceptBg, bar: P.conceptBar, label: title || "Key Concept" },
    pitfall: { bg: P.pitfallBg, bar: P.pitfallBar, label: title || "Pitfall" },
  }[kind];
  const children = [];
  if (conf.label) {
    children.push(new Paragraph({
      spacing: { line: 300, after: 100 },
      children: [new TextRun({ text: conf.label, bold: true, size: 22, font: HEAD_FONT, color: conf.bar })],
    }));
  }
  paragraphs.forEach((t, i) => children.push(new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { line: 300, after: i === paragraphs.length - 1 ? 0 : 80 },
    children: inlineRuns(t, { size: 22 }),
  })));
  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: {
      top: NB, bottom: NB, right: NB,
      left: { style: BorderStyle.SINGLE, size: 24, color: conf.bar },
      insideHorizontal: NB, insideVertical: NB,
    },
    rows: [new TableRow({
      cantSplit: false,
      children: [new TableCell({
        width: { size: 100, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: conf.bg },
        margins: { top: 140, bottom: 140, left: 200, right: 200 },
        children,
      })],
    })],
  }), new Paragraph({ spacing: { after: 120 }, children: [] })];
}

// Figure with caption
let figCount = 0;
export function figure(imgPath, caption, displayWidth = 480) {
  const resolved = resolveImage(imgPath);
  if (!resolved) {
    return [new Paragraph({
      spacing: { line: 312, after: 120 },
      children: inlineRuns(`[Figure unavailable: ${imgPath}]`, { italics: true }),
    })];
  }
  figCount += 1;
  const buf = fs.readFileSync(resolved);
  const dims = sizeOf.imageSize ? sizeOf.imageSize(buf) : sizeOf(buf);
  const w = displayWidth;
  const h = Math.round(w * (dims.height / dims.width));
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      keepNext: true,
      spacing: { before: 160, after: 60 },
      children: [new ImageRun({ data: buf, transformation: { width: w, height: h }, type: "png" })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 160, line: 276 },
      children: [new TextRun({
        text: `Figure ${figCount}: ${caption}`,
        italics: true, size: 20, color: "555555", font: BODY_FONT,
      })],
    }),
  ];
}

import path from "path";
import { fileURLToPath } from "url";
function resolveImage(p) {
  const candidates = [
    p,
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../books", p),
    path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../", p),
  ];
  for (const c of candidates) if (fs.existsSync(c)) return c;
  return null;
}

// ── Markdown block parser ────────────────────────────────────────────
export function parseMarkdown(md) {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let listNumberingIdx = 0;
  const numberingConfigs = [];
  let i = 0;
  let paraBuf = [];
  let listKind = null; // "bullet" | number reference name
  let listBuf = [];

  const flushPara = () => {
    if (paraBuf.length) {
      out.push(bodyPara(paraBuf.join(" ")));
      paraBuf = [];
    }
  };
  const flushList = () => {
    if (listBuf.length) {
      if (listKind === "bullet") {
        for (const item of listBuf) {
          out.push(new Paragraph({
            bullet: { level: 0 },
            spacing: { line: 312, after: 60 },
            children: inlineRuns(item),
          }));
        }
      } else {
        const ref = `num-${numberingConfigs.length + 1}`;
        numberingConfigs.push(ref);
        for (const item of listBuf) {
          out.push(new Paragraph({
            numbering: { reference: ref, level: 0 },
            spacing: { line: 312, after: 60 },
            children: inlineRuns(item),
          }));
        }
      }
      listBuf = []; listKind = null;
    }
  };

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    // fenced code
    if (trimmed.startsWith("```")) {
      flushPara(); flushList();
      i += 1;
      const code = [];
      while (i < lines.length && !lines[i].trim().startsWith("```")) { code.push(lines[i]); i += 1; }
      i += 1;
      out.push(...codeBlock(code));
      continue;
    }

    // box / figure blocks
    if (trimmed.startsWith(":::")) {
      flushPara(); flushList();
      const kind = trimmed.slice(3).trim();
      const boxTitle = kind.split(" ").slice(1).join(" ") || undefined;
      const boxKind = kind.split(" ")[0];
      i += 1;
      const inner = [];
      while (i < lines.length && lines[i].trim() !== ":::") { inner.push(lines[i]); i += 1; }
      i += 1;
      if (boxKind === "figure") {
        const img = boxTitle; // path is on the :::figure <path> line
        const caption = inner.join(" ").trim();
        out.push(...figure(img, caption));
      } else if (["frame", "concept", "pitfall"].includes(boxKind)) {
        out.push(...calloutBox(boxKind, boxTitle, inner.filter(t => t.trim())));
      }
      continue;
    }

    // table
    if (trimmed.startsWith("|")) {
      flushPara(); flushList();
      const tbl = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const cells = lines[i].trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(c => c.trim());
        if (!cells.every(c => /^:?-{3,}:?$/.test(c))) tbl.push(cells);
        i += 1;
      }
      if (tbl.length) out.push(dataTable(tbl), new Paragraph({ spacing: { after: 100 }, children: [] }));
      continue;
    }

    // headings
    const h = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      flushPara(); flushList();
      out.push(heading(h[2], h[1].length));
      i += 1;
      continue;
    }

    // quote
    if (trimmed.startsWith("> ")) {
      flushPara(); flushList();
      out.push(quotePara(trimmed.slice(2)));
      i += 1;
      continue;
    }

    // bullets
    if (/^- /.test(trimmed)) {
      flushPara();
      if (listKind && listKind !== "bullet") flushList();
      listKind = "bullet";
      listBuf.push(trimmed.slice(2));
      i += 1;
      continue;
    }

    // numbered
    const num = trimmed.match(/^(\d+)\.\s+(.*)$/);
    if (num) {
      flushPara();
      if (listKind === "bullet") flushList();
      listKind = "number";
      listBuf.push(num[2]);
      i += 1;
      continue;
    }

    // blank
    if (!trimmed) { flushPara(); flushList(); i += 1; continue; }

    // paragraph continuation
    if (listKind) flushList();
    paraBuf.push(trimmed);
    i += 1;
  }
  flushPara(); flushList();
  return { children: out, numberingConfigs };
}

// ── Cover recipe R1 (from docx skill design-system) ──────────────────
function estimateTextWidth(text, pt) {
  let width = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0);
    const isCJK = (code >= 0x4E00 && code <= 0x9FFF) || (code >= 0x3400 && code <= 0x4DBF) ||
      (code >= 0x3000 && code <= 0x303F) || (code >= 0xFF00 && code <= 0xFFEF);
    width += isCJK ? pt * 20 : pt * 11;
  }
  return width;
}

function splitTitleLines(title, charsPerLine) {
  if (title.length <= charsPerLine) return [title];
  const breakAfter = new Set([..."，。、；：！？", ..."的与和及之在于为", ..."-_—–·/&", " ", "\t"]);
  const lines = [];
  let remaining = title;
  while (remaining.length > charsPerLine) {
    let breakAt = -1;
    for (let i = charsPerLine; i >= Math.floor(charsPerLine * 0.6); i--) {
      if (i < remaining.length && breakAfter.has(remaining[i - 1])) { breakAt = i; break; }
    }
    if (breakAt === -1) {
      const limit = Math.min(remaining.length, Math.ceil(charsPerLine * 1.3));
      for (let i = charsPerLine + 1; i < limit; i++) {
        if (breakAfter.has(remaining[i - 1])) { breakAt = i; break; }
      }
    }
    if (breakAt === -1) breakAt = charsPerLine;
    lines.push(remaining.slice(0, breakAt).trim());
    remaining = remaining.slice(breakAt).trim();
  }
  if (remaining) lines.push(remaining);
  if (lines.length > 1 && lines[lines.length - 1].length <= 2) {
    const last = lines.pop();
    lines[lines.length - 1] += last;
  }
  return lines;
}

function calcTitleLayout(title, maxWidthTwips, preferredPt = 40, minPt = 24) {
  // Latin-aware: estimate chars per line via average glyph width
  const charsPerLine = (pt) => {
    const avg = estimateTextWidth(title, pt) / Math.max(title.length, 1);
    return Math.max(2, Math.floor(maxWidthTwips / avg));
  };
  let titlePt = preferredPt, lines;
  while (titlePt >= minPt) {
    lines = splitTitleLines(title, charsPerLine(titlePt));
    if (lines.length <= 3) break;
    titlePt -= 2;
  }
  if (!lines || lines.length > 3) { lines = splitTitleLines(title, charsPerLine(minPt)); titlePt = minPt; }
  return { titlePt, titleLines: lines };
}

function calcCoverSpacing(params) {
  const {
    titleLineCount = 1, titlePt = 36, hasSubtitle = false,
    hasEnglishLabel = false, metaLineCount = 0,
    fixedHeight = 800, pageHeight = 16838,
  } = params;
  const SAFETY = 1200;
  const usableHeight = pageHeight - SAFETY;
  const titleHeight = titleLineCount * (titlePt * 23 + 200);
  const subtitleHeight = hasSubtitle ? (12 * 23 + 600) : 0;
  const englishLabelHeight = hasEnglishLabel ? (9 * 23 + 600) : 0;
  const metaHeight = metaLineCount * (10 * 23 + 100);
  const implicitParaHeight = 3 * 300;
  const contentHeight = titleHeight + subtitleHeight + englishLabelHeight +
                        metaHeight + fixedHeight + implicitParaHeight;
  const remainingSpace = usableHeight - contentHeight;
  const safeRemaining = Math.max(remainingSpace, 400);
  const FOOTER_MIN = 800;
  const rawTop = Math.floor(safeRemaining * 0.45);
  const rawBottom = Math.floor(safeRemaining * 0.45);
  const bottomSpacing = Math.max(rawBottom, FOOTER_MIN);
  const topSpacing = Math.max(rawTop - Math.max(0, FOOTER_MIN - rawBottom), 400);
  const midSpacing = Math.max(safeRemaining - topSpacing - bottomSpacing, 0);
  return { topSpacing, midSpacing, bottomSpacing };
}

export function buildCoverR1(config) {
  const C = config.palette;
  const padL = 1200, padR = 800;
  const availableWidth = 11906 - padL - padR - 300;
  const { titlePt, titleLines } = calcTitleLayout(config.title, availableWidth, 40, 24);
  const titleSize = titlePt * 2;
  const spacing = calcCoverSpacing({
    titleLineCount: titleLines.length, titlePt,
    hasSubtitle: !!config.subtitle, hasEnglishLabel: !!config.englishLabel,
    metaLineCount: (config.metaLines || []).length,
    fixedHeight: 400,
  });
  const accentLeft = { style: BorderStyle.SINGLE, size: 8, color: C.accent, space: 12 };
  const children = [];
  children.push(new Paragraph({ spacing: { before: spacing.topSpacing } }));
  if (config.englishLabel) {
    children.push(new Paragraph({
      indent: { left: padL, right: padR }, spacing: { after: 500 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: C.accent, space: 8 } },
      children: [new TextRun({ text: config.englishLabel.split("").join("  "),
        size: 18, color: C.accent, font: { ascii: "Calibri", eastAsia: "SimHei" }, characterSpacing: 40 })],
    }));
  }
  for (let i = 0; i < titleLines.length; i++) {
    children.push(new Paragraph({
      indent: { left: padL },
      spacing: { after: i < titleLines.length - 1 ? 100 : 300, line: Math.ceil(titlePt * 23), lineRule: "atLeast" },
      children: [new TextRun({ text: titleLines[i], size: titleSize, bold: true,
        color: C.titleColor, font: { eastAsia: "SimHei", ascii: "Arial" } })],
    }));
  }
  if (config.subtitle) {
    children.push(new Paragraph({
      indent: { left: padL }, spacing: { after: 800 },
      children: [new TextRun({ text: config.subtitle, size: 24, color: C.subtitleColor,
        font: { eastAsia: "Microsoft YaHei", ascii: "Arial" } })],
    }));
  }
  for (const line of (config.metaLines || [])) {
    children.push(new Paragraph({
      indent: { left: padL + 200 }, spacing: { after: 80 },
      border: { left: accentLeft },
      children: [new TextRun({ text: line, size: 24, color: C.metaColor,
        font: { eastAsia: "Microsoft YaHei", ascii: "Arial" } })],
    }));
  }
  children.push(new Paragraph({ spacing: { before: spacing.bottomSpacing } }));
  children.push(new Paragraph({
    indent: { left: padL, right: padR },
    border: { top: { style: BorderStyle.SINGLE, size: 2, color: C.accent, space: 8 } },
    spacing: { before: 200 },
    children: [
      new TextRun({ text: config.footerLeft || "", size: 16, color: C.footerColor, font: { ascii: "Arial" } }),
      new TextRun({ text: "                                        " }),
      new TextRun({ text: config.footerRight || "", size: 16, color: C.footerColor, font: { ascii: "Arial" } }),
    ],
  }));
  return [new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    layout: TableLayoutType.FIXED,
    borders: allNoBorders,
    rows: [new TableRow({
      height: { value: 16838, rule: "exact" },
      children: [new TableCell({
        shading: { type: ShadingType.CLEAR, fill: C.bg }, borders: noBorders,
        children,
      })],
    })],
  })];
}

// ── Document assembly helper ─────────────────────────────────────────
export function makeDoc({ cover, frontChildren, bodyChildren, headerText, numberingConfigs }) {
  const pgSize = { width: 11906, height: 16838 };
  const pgMargin = { top: 1440, bottom: 1440, left: 1701, right: 1417 };
  const runHeader = () => new Header({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: P.innerLine, space: 4 } },
      children: [new TextRun({ text: headerText, size: 18, color: "888888", font: HEAD_FONT })],
    })],
  });
  const pageFooter = () => new Footer({
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({ text: "Draft Edition · ", size: 18, color: "888888", font: HEAD_FONT }),
        new TextRun({ children: [PageNumber.CURRENT], size: 18, color: "888888", font: HEAD_FONT }),
      ],
    })],
  });
  const numbering = {
    config: (numberingConfigs || []).map(reference => ({
      reference,
      levels: [{
        level: 0, format: LevelFormat.DECIMAL, text: "%1.",
        alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720, hanging: 360 } } },
      }],
    })),
  };
  return new Document({
    numbering,
    styles: {
      default: {
        document: {
          run: { font: BODY_FONT, size: 24, color: P.body },
          paragraph: { spacing: { line: 312 } },
        },
        heading1: {
          run: { font: HEAD_FONT, size: 30, bold: true, color: P.primary },
          paragraph: { spacing: { before: 400, after: 200, line: 312 }, outlineLevel: 0 },
        },
        heading2: {
          run: { font: HEAD_FONT, size: 26, bold: true, color: P.primary },
          paragraph: { spacing: { before: 300, after: 140, line: 312 }, outlineLevel: 1 },
        },
        heading3: {
          run: { font: HEAD_FONT, size: 24, bold: true, color: P.primary },
          paragraph: { spacing: { before: 240, after: 100, line: 312 }, outlineLevel: 2 },
        },
      },
    },
    sections: [
      ...(cover ? [{
        properties: { page: { size: pgSize, margin: { top: 0, bottom: 0, left: 0, right: 0 } } },
        children: cover,
      }] : []),
      ...(frontChildren ? [{
        properties: {
          type: SectionType.NEXT_PAGE,
          page: { size: pgSize, margin: pgMargin,
                  pageNumbers: { start: 1, formatType: NumberFormat.UPPER_ROMAN } },
        },
        headers: { default: runHeader() },
        footers: { default: pageFooter() },
        children: frontChildren,
      }] : []),
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: { size: pgSize, margin: pgMargin,
                  pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } },
        },
        headers: { default: runHeader() },
        footers: { default: pageFooter() },
        children: bodyChildren,
      },
    ],
  });
}

export function tocBlock(title = "Table of Contents", opts = {}) {
  const trailingPageBreak = opts.trailingPageBreak !== false;
  const parts = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 480, after: 360 },
      children: [new TextRun({ text: title, bold: true, size: 32, font: HEAD_FONT, color: P.primary })],
    }),
    new TableOfContents("Table of Contents", { hyperlink: true, headingStyleRange: "1-2" }),
    new Paragraph({
      spacing: { before: 200 },
      children: [new TextRun({
        text: "Note: This Table of Contents is generated via field codes. To ensure page number accuracy after editing, please right-click the TOC and select \"Update Field.\"",
        italics: true, size: 18, color: "888888",
      })],
    }),
  ];
  if (trailingPageBreak) parts.push(new Paragraph({ children: [new PageBreak()] }));
  return parts;
}

export async function writeDoc(doc, outPath) {
  const buf = await Packer.toBuffer(doc);
  fs.writeFileSync(outPath, buf);
  console.log("wrote", outPath, buf.length, "bytes");
}
