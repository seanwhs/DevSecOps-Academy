// Assessments — quiz engine + mastery tracker (view, reset, export/import, CSV).
import { useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Select } from "../components/ui";
import { validateQuizBank, scoreQuiz, quizToCsv, type QuizItem, type QuizBank } from "../lib/quiz";
import { masteryToCsv } from "../lib/mastery";
import { useMastery } from "../lib/mastery-context";

const EXAM_URL = `${import.meta.env.BASE_URL}content/quiz-bank.json`;

export default function Assessments() {
  const mastery = useMastery();
  const [bank, setBank] = useState<QuizBank | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [kind, setKind] = useState<"all" | QuizItem["kind"]>("all");
  const [topic, setTopic] = useState<string>("all");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [importText, setImportText] = useState("");
  const [importMsg, setImportMsg] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void fetch(EXAM_URL)
      .then((r) => r.json())
      .then((data: unknown) => {
        if (!alive) return;
        const check = validateQuizBank(data);
        if (!check.ok) {
          setError(`Problem bank failed schema validation: ${check.errors.slice(0, 3).join("; ")}`);
          return;
        }
        setBank(data as QuizBank);
      })
      .catch((e: Error) => alive && setError(e.message));
    return () => { alive = false; };
  }, []);

  const items = useMemo(() => {
    if (!bank) return [];
    return bank.items.filter((i) => (kind === "all" || i.kind === kind) && (topic === "all" || i.topic === topic));
  }, [bank, kind, topic]);

  const topics = useMemo(() => (bank ? Array.from(new Set(bank.items.map((i) => i.topic))).sort() : []), [bank]);
  const result = useMemo(() => scoreQuiz(items, { answers }), [items, answers]);

  const submit = () => {
    setSubmitted(true);
    for (const s of result.scored) {
      if (s.correct) mastery.markCorrect(s.item.id);
    }
  };

  const download = (name: string, content: string, mime: string) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: mime }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  if (error) return <p role="alert" className="text-[var(--bad)]">{error}</p>;
  if (!bank) return <p className="text-[var(--dim)]" role="status">Loading problem bank…</p>;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Assessments &amp; Mastery Tracker</h1>
          <p className="text-sm text-[var(--dim)]">Every item carries its answer and a rationale — the bank is schema-checked at load and by the repo audit.</p>
        </div>
        <Badge>{bank.items.length} validated items</Badge>
      </header>

      <div className="flex flex-wrap gap-3">
        <Select value={kind} onChange={(e) => { setKind(e.target.value as typeof kind); setSubmitted(false); setAnswers({}); }} aria-label="Assessment kind">
          <option value="all">All kinds</option>
          <option value="chapter-check">Chapter checks</option>
          <option value="lab-checkpoint">Lab checkpoints</option>
          <option value="exam">Final exam</option>
        </Select>
        <Select value={topic} onChange={(e) => { setTopic(e.target.value); setSubmitted(false); setAnswers({}); }} aria-label="Topic">
          <option value="all">All topics</option>
          {topics.map((t) => <option key={t} value={t}>{t}</option>)}
        </Select>
        <Button variant="outline" onClick={() => download("problem-bank.csv", quizToCsv(items), "text/csv")}>
          Export bank (CSV)
        </Button>
      </div>

      <Card>
        <CardHeader><CardTitle>{items.length} questions — answer, then Submit</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          {items.map((q, i) => (
            <div key={q.id} className="rounded-lg border border-[var(--border)] p-4">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div className="font-semibold">{i + 1}. {q.question}</div>
                <span className="whitespace-nowrap text-xs text-[var(--dim)]">{q.difficulty} · {q.kind}</span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {q.options.map((opt, oi) => {
                  const chosen = answers[q.id] === oi;
                  const isAnswer = submitted && oi === q.answerIndex;
                  const wrongChoice = submitted && chosen && oi !== q.answerIndex;
                  return (
                    <button
                      key={oi}
                      onClick={() => !submitted && setAnswers({ ...answers, [q.id]: oi })}
                      aria-pressed={chosen}
                      className={`rounded-lg border px-3 py-2 text-left text-sm cursor-pointer ${
                        isAnswer ? "border-[#52c7a5] bg-[rgba(82,199,165,0.12)]"
                        : wrongChoice ? "border-[#e36c5c] bg-[rgba(227,108,92,0.12)]"
                        : chosen ? "border-[var(--primary)] bg-[rgba(55,220,242,0.08)]"
                        : "border-[var(--border)] hover:bg-[var(--surface-2)]"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {submitted && (
                <p className="mt-2 text-xs text-[var(--dim)]">
                  <strong className="text-[#52c7a5]">Why:</strong> {q.rationale}
                </p>
              )}
            </div>
          ))}
          {!submitted ? (
            <Button onClick={submit} disabled={Object.keys(answers).length === 0}>Submit answers</Button>
          ) : (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-4">
              <div className="text-lg font-bold">
                Score: {result.correct}/{result.total} ({result.pct}%){result.pct >= 80 ? " — distinction line cleared" : result.pct >= 60 ? " — pass line cleared" : " — review and retry"}
              </div>
              <p className="mt-1 text-sm text-[var(--dim)]">Correct answers were recorded in your mastery tracker.</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Mastery tracker</CardTitle></CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div><div className="text-2xl font-bold text-[var(--primary)]">{mastery.state.visited.length}</div><div className="text-xs text-[var(--dim)]">visited</div></div>
            <div><div className="text-2xl font-bold text-[var(--primary)]">{mastery.state.labCompleted.length}</div><div className="text-xs text-[var(--dim)]">labs done</div></div>
            <div><div className="text-2xl font-bold text-[var(--primary)]">{mastery.state.selfCheckCorrect.length}</div><div className="text-xs text-[var(--dim)]">correct</div></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => download("mastery-export.json", JSON.stringify(mastery.state, null, 2), "application/json")}>
              Export JSON
            </Button>
            <Button variant="outline" onClick={() => download("mastery-export.csv", masteryToCsv(mastery.state), "text/csv")}>
              Export CSV
            </Button>
            <Button variant="destructive" onClick={() => mastery.replace({ visited: [], labCompleted: [], selfCheckCorrect: [], updatedAt: new Date().toISOString() })}>
              Reset tracker
            </Button>
          </div>
          <div className="rounded-lg border border-[var(--border)] p-3">
            <label htmlFor="mastery-import" className="mb-1 block text-xs text-[var(--dim)]">Paste a mastery export to restore / merge on another device:</label>
            <textarea
              id="mastery-import"
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              className="h-24 w-full rounded-lg border border-[var(--border)] bg-[#10263a] p-2 font-mono text-xs text-[var(--text)]"
              placeholder='{"visited":[…],"labCompleted":[…],"selfCheckCorrect":[…],"updatedAt":"…"}'
            />
            <div className="mt-2 flex items-center gap-3">
              <Button
                variant="secondary"
                onClick={() => {
                  try {
                    const parsed: unknown = JSON.parse(importText);
                    const v = parsed as Record<string, unknown>;
                    const replaced = {
                      visited: Array.isArray(v.visited) ? (v.visited as string[]) : [],
                      labCompleted: Array.isArray(v.labCompleted) ? (v.labCompleted as string[]) : [],
                      selfCheckCorrect: Array.isArray(v.selfCheckCorrect) ? (v.selfCheckCorrect as string[]) : [],
                      updatedAt: typeof v.updatedAt === "string" ? v.updatedAt : new Date().toISOString(),
                    };
                    mastery.replace(replaced);
                    setImportMsg("Imported and applied.");
                  } catch (e) {
                    setImportMsg(`Import failed: ${(e as Error).message}`);
                  }
                }}
              >
                Import
              </Button>
              {importMsg && <span className="text-xs text-[var(--dim)]">{importMsg}</span>}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
