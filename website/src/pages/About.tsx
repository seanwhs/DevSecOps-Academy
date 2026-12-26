// About — the author bio (mandated text) and ecosystem credits.
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui";

export default function About() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">About</h1>
      <Card>
        <CardHeader><CardTitle>The author</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-[var(--text)]">
          <p>
            <strong>Sean Wong</strong> is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified
            Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and cybersecurity
            operations, designing secure, AI-augmented systems for high-stakes environments. Through training in Singapore
            and regulated industries, he helps engineers and technical leaders move from experimental AI pilots to
            resilient production systems.
          </p>
          <p className="text-sm text-[var(--dim)]">
            This portal, the books, the workbook, the tutorial series, and the PipelineForge simulator form one
            open educational ecosystem — free to use, adapt, and share under MIT (code) and CC BY-SA 4.0 (text and figures).
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>The ecosystem, in one map</CardTitle></CardHeader>
        <CardContent className="text-sm text-[var(--dim)]">
          <ul className="list-disc space-y-1 pl-5">
            <li><strong className="text-[var(--text)]">Main book</strong> — 12 chapters applying the Four-Question Framework with Applied / Analytical / Deep-Dive layers.</li>
            <li><strong className="text-[var(--text)]">Companion workbook</strong> — eleven labs, four worksheets, five debugging challenges, full answer keys.</li>
            <li><strong className="text-[var(--text)]">Tutorial series</strong> — nine parts building PipelineForge: engine, gates, seeded RNG, scanners, CLI, storage, sandbox, CI.</li>
            <li><strong className="text-[var(--text)]">PipelineForge</strong> — a deterministic DevSecOps pipeline simulator: the same engine runs the CLI, the labs, and this portal's sandbox.</li>
            <li><strong className="text-[var(--text)]">Training kit</strong> — 24-slide deck with speaker notes, trainer guide, student guide, all with Draft Edition labeling.</li>
            <li><strong className="text-[var(--text)]">3D portal</strong> — this reader, the sandboxed live demo, Pipeline Defense 3D, assessments, and your local-only library.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
