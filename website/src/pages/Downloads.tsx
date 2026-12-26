// Downloads — direct links to every artifact in public/downloads.
import { Badge, Card, CardContent, CardHeader, CardTitle } from "../components/ui";

interface Dl { file: string; title: string; desc: string; kind: string; size: string }

const GROUPS: { group: string; items: Dl[] }[] = [
  {
    group: "Books",
    items: [
      { file: "main-book.pdf", title: "Main Book (PDF)", desc: "DevSecOps Foundations & Practice — 12 chapters, diagrams, cartoons, glossary", kind: "pdf", size: "~1.9 MB" },
      { file: "main-book.docx", title: "Main Book (DOCX)", desc: "Editable Word edition", kind: "docx", size: "~1.1 MB" },
      { file: "companion-workbook.pdf", title: "Companion Workbook (PDF)", desc: "Labs, pitfall traps, worksheets, complete answer keys", kind: "pdf", size: "~0.4 MB" },
      { file: "companion-workbook.docx", title: "Companion Workbook (DOCX)", desc: "Editable Word edition", kind: "docx", size: "~0.1 MB" },
    ],
  },
  {
    group: "Training",
    items: [
      { file: "slide-deck.pptx", title: "Slide Deck (PPTX)", desc: "24 slides with full speaker notes and lab cues", kind: "pptx", size: "~5 MB" },
      { file: "slide-deck.pdf", title: "Slide Deck (PDF)", desc: "Print/share edition of the deck", kind: "pdf", size: "~2 MB" },
      { file: "trainer-guide.pdf", title: "Trainer Guide (PDF)", desc: "Six-week timetable, demo scripts, misconceptions, troubleshooting matrix", kind: "pdf", size: "~0.2 MB" },
      { file: "trainer-guide.docx", title: "Trainer Guide (DOCX)", desc: "Editable Word edition", kind: "docx", size: "~0.1 MB" },
      { file: "student-guide.pdf", title: "Student Guide (PDF)", desc: "Prep checklist, weekly summaries, checkpoints, action plan", kind: "pdf", size: "~0.2 MB" },
      { file: "student-guide.docx", title: "Student Guide (DOCX)", desc: "Editable Word edition", kind: "docx", size: "~0.1 MB" },
    ],
  },
  {
    group: "Tutorials",
    items: [
      { file: "tutorials-bundle.pdf", title: "Tutorial Series (PDF bundle)", desc: "Part 0–8: build PipelineForge — Target → Concept → Implementation → Verification", kind: "pdf", size: "~0.3 MB" },
    ],
  },
];

const base = import.meta.env.BASE_URL;

export default function Downloads() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Downloads</h1>
        <p className="text-[var(--dim)]">Every artifact ships with the repository — no account, no tracking, all Draft Edition.</p>
      </header>
      {GROUPS.map((g) => (
        <section key={g.group}>
          <h2 className="mb-3 text-lg font-bold">{g.group}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {g.items.map((d) => (
              <Card key={d.file}>
                <CardHeader className="pb-1">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{d.title}</CardTitle>
                    <Badge>{d.kind}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="mb-3 text-sm text-[var(--dim)]">{d.desc}</p>
                  <a
                    href={`${base}downloads/${d.file}`}
                    download
                    className="inline-block rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-[#06222c] hover:brightness-110"
                  >
                    Download ({d.size})
                  </a>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      ))}
      <p className="text-xs text-[var(--dim)]">
        Licenses: code MIT · text and figures CC BY-SA 4.0. See THIRD_PARTY_NOTICES.md in the repository for dependency attribution,
        and public/content/attributions.json for media attribution.
      </p>
    </div>
  );
}
