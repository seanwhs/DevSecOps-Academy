#!/usr/bin/env python3
"""Generate website/public/content/*.json from the book sources.

Outputs: main-book.json, workbook.json, tutorials.json, student-guide.json,
quiz-bank.json (from scripts/quiz-bank source below), attributions.json.
Also copies charts into public/content/charts/ for the reader's figures.
License: MIT (DevSecOps Academy ecosystem).
"""
import json
import os
import re
import shutil
from pathlib import Path

ROOT = Path("/home/z/my-project/devsecops-academy")
SRC = ROOT / "books/src"
TUT = ROOT / "tutorials"
TRAINING = ROOT / "training"
BOOKS = ROOT / "books"
CONTENT = ROOT / "website/public/content"
DOWNLOADS = ROOT / "website/public/downloads"


def title_of_h1(md: str, fallback: str) -> str:
    m = re.search(r"^# (.+)$", md, re.M)
    return m.group(1).strip() if m else fallback


def chapters_from(paths):
    out = []
    for p, fallback_title in paths:
        md = Path(p).read_text(encoding="utf-8")
        out.append({
            "id": Path(p).stem,
            "title": title_of_h1(md, fallback_title),
            "markdown": md,
        })
    return out


def merge_addenda(chapters):
    """Append each add-chNN section to the chapter before it."""
    out = []
    for c in chapters:
        if c["id"].startswith("add-"):
            out[-1]["markdown"] = out[-1]["markdown"].rstrip() + "\n\n" + c["markdown"].lstrip()
        else:
            out.append(c)
    return out


def main() -> None:
    CONTENT.mkdir(parents=True, exist_ok=True)
    DOWNLOADS.mkdir(parents=True, exist_ok=True)
    charts_dst = CONTENT / "charts"
    if charts_dst.exists():
        shutil.rmtree(charts_dst)
    shutil.copytree(BOOKS / "charts", charts_dst)

    # ── main book ──
    chapter_files = sorted(f for f in os.listdir(SRC) if re.match(r"^ch\d{2}-.*\.md$", f))
    book_paths = []
    for f in chapter_files:
        num = f[2:4]
        book_paths.append((SRC / f, f))
        add = SRC / f"add-ch{num}.md"
        if add.exists():
            book_paths.append((add, f))
    main_book = {
        "slug": "main-book",
        "kind": "book",
        "title": "Main Book — DevSecOps Foundations & Practice",
        "description": "Building Secure, High-Velocity Delivery Pipelines — complete Draft Edition text with figures.",
        "chapters": merge_addenda(chapters_from(book_paths)) + chapters_from([(SRC / "99-appendix.md", "Appendices")]),
    }
    (CONTENT / "main-book.json").write_text(json.dumps(main_book, ensure_ascii=False, indent=1), encoding="utf-8")

    # ── workbook ──
    workbook = {
        "slug": "workbook",
        "kind": "workbook",
        "title": "Companion Workbook",
        "description": "Labs, pitfall traps, architecture worksheets, debugging challenges, and complete answer keys.",
        "chapters": chapters_from([
            (SRC / "wb-front.md", "About This Workbook"),
            (SRC / "wb-labs.md", "Labs"),
            (SRC / "wb-answers.md", "Worksheets and Answer Keys"),
        ]),
    }
    (CONTENT / "workbook.json").write_text(json.dumps(workbook, ensure_ascii=False, indent=1), encoding="utf-8")

    # ── tutorials ──
    tut_files = sorted(TUT.glob("part-*.md"))
    tutorials = {
        "slug": "tutorials",
        "kind": "tutorial",
        "title": "Tutorial Series — Build PipelineForge",
        "description": "Nine parts, each structured as The Target → The Concept → The Implementation → The Verification.",
        "chapters": chapters_from([(p, p.stem) for p in tut_files]),
    }
    (CONTENT / "tutorials.json").write_text(json.dumps(tutorials, ensure_ascii=False, indent=1), encoding="utf-8")

    # ── student guide (split by H1) ──
    guide_md = (TRAINING / "student-guide.md").read_text(encoding="utf-8")
    parts = re.split(r"(?m)^# ", guide_md)
    guide_chapters = []
    for i, part in enumerate([p for p in parts if p.strip()]):
        text = "# " + part if not part.startswith("#") else part
        guide_chapters.append({
            "id": f"guide-{i+1}",
            "title": title_of_h1(text, f"Section {i+1}"),
            "markdown": text.strip(),
        })
    student_guide = {
        "slug": "student-guide",
        "kind": "guide",
        "title": "Student Guide",
        "description": "Preparation checklist, weekly summaries, checkpoints, glossary, action plan.",
        "chapters": guide_chapters,
    }
    (CONTENT / "student-guide.json").write_text(json.dumps(student_guide, ensure_ascii=False, indent=1), encoding="utf-8")

    # ── attributions manifest (media + figures) ──
    attributions = {
        "manifest_version": "1.0.0",
        "figures": [
            {
                "files": sorted(f for f in os.listdir(BOOKS / "charts") if f.startswith(("dora", "test", "advisory", "canary", "burn", "precision", "reconciliation", "commit"))),
                "author": "DevSecOps Academy (generated with matplotlib)",
                "license": "CC BY-SA 4.0",
                "note": "Illustrative modeling parameters / sample data — captions in the book state this.",
            },
            {
                "files": sorted(f for f in os.listdir(BOOKS / "charts") if f.startswith("cartoon")),
                "author": "AI-generated illustration for the DevSecOps Academy course (z-ai image generation)",
                "license": "CC BY-SA 4.0",
                "note": "Wordless cartoon panels; marked as illustrative in captions.",
            },
        ],
        "third_party_media": [],
    }
    (CONTENT / "attributions.json").write_text(json.dumps(attributions, indent=2), encoding="utf-8")

    # ── downloads staging ──
    for f in ["main-book.pdf", "main-book.docx", "companion-workbook.pdf", "companion-workbook.docx"]:
        src = BOOKS / f
        if src.exists():
            shutil.copy2(src, DOWNLOADS / f)
    for f in ["slide-deck.pptx", "slide-deck.pdf", "trainer-guide.pdf", "trainer-guide.docx", "student-guide.pdf", "student-guide.docx"]:
        src = TRAINING / f
        if src.exists():
            shutil.copy2(src, DOWNLOADS / f)
        else:
            alt = Path("/home/z/my-project/download/slides") / f if f.startswith("slide-deck") else None
            if alt and alt.exists():
                shutil.copy2(alt, DOWNLOADS / f)

    print("content generated:")
    for f in sorted(CONTENT.glob("*.json")):
        print(" ", f.name, f.stat().st_size, "bytes")
    for f in sorted(DOWNLOADS.iterdir()):
        print("  dl:", f.name, f.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
