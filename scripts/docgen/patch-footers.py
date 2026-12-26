#!/usr/bin/env python3
"""Post-process docx footers/page-numbering for WPS+Word compatibility.

Per docx skill references/toc.md:
  - Roman section footer instrText -> PAGE \\* ROMAN \\* MERGEFORMAT
  - Arabic section footer instrText -> PAGE \\* arabic \\* MERGEFORMAT
  - Remove empty <w:pgNumType/> from sections (cover)
Usage: python3 patch-footers.py <file.docx>
"""
import re
import shutil
import sys
import tempfile
import zipfile
from pathlib import Path


def main(path: str) -> None:
    src = Path(path)
    tmpdir = Path(tempfile.mkdtemp())
    with zipfile.ZipFile(src) as z:
        z.extractall(tmpdir)

    doc_xml_path = tmpdir / "word" / "document.xml"
    xml = doc_xml_path.read_text(encoding="utf-8")
    # Remove empty pgNumType emitted for the cover section
    xml_new = xml.replace("<w:pgNumType/>", "")
    doc_xml_path.write_text(xml_new, encoding="utf-8")

    # Determine which footers belong to Roman vs Arabic sections by matching
    # footer relationship ids used in each sectPr.
    # Simpler robust approach: patch by order — footer files referenced by
    # section with UPPER_ROMAN fmt get ROMAN; others get arabic.
    sect_blocks = re.findall(r"<w:sectPr[^>]*>.*?</w:sectPr>", xml_new, re.S)
    roman_footer_ids, arabic_footer_ids = set(), set()
    for block in sect_blocks:
        fmt = "roman" if 'w:fmt="upperRoman"' in block else "arabic"
        for rid in re.findall(r'<w:footerReference[^>]*r:id="(rId\d+)"', block):
            (roman_footer_ids if fmt == "roman" else arabic_footer_ids).add(rid)

    rels = (tmpdir / "word" / "_rels" / "document.xml.rels").read_text(encoding="utf-8")
    rid_to_target = dict(re.findall(r'Id="(rId\d+)"[^>]*Target="([^"]+)"', rels))

    def patch_footer(fname: str, switch: str) -> None:
        fpath = tmpdir / "word" / Path(fname).name
        if not fpath.exists():
            return
        fxml = fpath.read_text(encoding="utf-8")
        fxml_new = re.sub(
            r"(<w:instrText[^>]*>)\s*PAGE\s*(</w:instrText>)",
            rf"\1 PAGE \\* {switch} \\* MERGEFORMAT \2",
            fxml,
        )
        fpath.write_text(fxml_new, encoding="utf-8")

    for rid in roman_footer_ids:
        if rid in rid_to_target:
            patch_footer(rid_to_target[rid], "ROMAN")
    for rid in arabic_footer_ids:
        if rid in rid_to_target:
            patch_footer(rid_to_target[rid], "arabic")

    out = src.with_suffix(".docx")
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(tmpdir.rglob("*")):
            if f.is_file():
                z.write(f, f.relative_to(tmpdir).as_posix())
    shutil.rmtree(tmpdir)
    print(f"patched {src}: roman={len(roman_footer_ids)} arabic={len(arabic_footer_ids)} footers")


if __name__ == "__main__":
    main(sys.argv[1])
