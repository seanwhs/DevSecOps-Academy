// Home — hero, feature cards, mastery snapshot.
import { Link } from "react-router-dom";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui";
import { useMastery } from "../lib/mastery-context";

const FEATURES = [
  { to: "/library", title: "Library", desc: "The full main book, workbook, tutorial series, and student guide — searchable, with rigor toggles and syntax highlighting.", tag: "28k+ words" },
  { to: "/live-demo", title: "Live Demo", desc: "Run the PipelineForge simulator in a sandboxed iframe: reset, full-screen, view source, client-side persistence.", tag: "sandbox" },
  { to: "/game", title: "3D Simulation", desc: "Defend the pipeline: catch malicious packages before they reach production. React Three Fiber, with a graceful non-3D fallback.", tag: "WebGL" },
  { to: "/assessments", title: "Assessments", desc: "Chapter checks and a final exam with scoring, explanations, and a mastery tracker with export/import.", tag: "quizzes" },
  { to: "/uploader", title: "Uploader", desc: "Drag in your own books, slides, comics, videos, and stories — validated, persisted in IndexedDB, exportable manifest.", tag: "IndexedDB" },
  { to: "/downloads", title: "Downloads", desc: "Every book PDF, the slide deck, trainer and student guides — direct downloads, no account, no tracking.", tag: "PDF/PPTX" },
];

export default function Home() {
  const mastery = useMastery();
  return (
    <div className="space-y-10">
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border)] bg-gradient-to-br from-[#0e2540] via-[var(--bg)] to-[#0a1a2b] px-6 py-14 sm:px-10">
        <Badge className="mb-4">Draft Edition · Free & open-source curriculum</Badge>
        <h1 className="max-w-3xl text-3xl font-extrabold leading-tight sm:text-5xl">
          Build delivery pipelines where the{" "}
          <span className="text-[var(--primary)]">fast path</span> and the{" "}
          <span className="text-[var(--accent)]">safe path</span> are the same path.
        </h1>
        <p className="mt-4 max-w-2xl text-[var(--dim)]">
          DevSecOps Foundations &amp; Practice is a complete learning ecosystem: a full-length book, a lab workbook with
          answer keys, a build-it-yourself tutorial series, a deterministic pipeline simulator, and a 3D learning portal —
          by Sean Wong, Enterprise Architect and ACTA-certified Technical Trainer, Singapore.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/library/main-book" className="rounded-lg bg-[var(--primary)] px-5 py-2.5 font-semibold text-[#06222c] hover:brightness-110">
            Start reading
          </Link>
          <Link to="/live-demo" className="rounded-lg border border-[var(--border)] px-5 py-2.5 font-semibold hover:bg-[var(--surface-2)]">
            Try the sandbox
          </Link>
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">The ecosystem</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Link key={f.to} to={f.to} className="group">
              <Card className="h-full transition-colors group-hover:border-[var(--primary)]">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{f.title}</CardTitle>
                    <Badge>{f.tag}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription>{f.desc}</CardDescription>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-xl font-bold">Your mastery snapshot</h2>
        <Card>
          <CardContent className="grid grid-cols-3 gap-4 pt-5 text-center">
            <div>
              <div className="text-3xl font-extrabold text-[var(--primary)]">{mastery.state.visited.length}</div>
              <div className="text-xs text-[var(--dim)]">sections visited</div>
            </div>
            <div>
              <div className="text-3xl font-extrabold text-[var(--primary)]">{mastery.state.labCompleted.length}</div>
              <div className="text-xs text-[var(--dim)]">labs completed</div>
            </div>
            <div>
              <div className="text-3xl font-extrabold text-[var(--primary)]">{mastery.state.selfCheckCorrect.length}</div>
              <div className="text-xs text-[var(--dim)]">checkpoints correct</div>
            </div>
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
