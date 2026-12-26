// 3D Pipeline Defense game page — lazy Scene + explicit WebGL fallback + HUD.
// Game rules teach supply-chain defense in depth: malicious packages (red, pulsing)
// must be caught before they reach production; benign ones must pass.
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "../components/ui";
import type { GameSnapshot, Package3D } from "../game/Scene";

const Scene = lazy(() => import("../game/Scene"));

const ROUND_SECONDS = 45;

function spawnTick(round: number): Omit<Package3D, "id">[] {
  const n = 1 + Math.floor(Math.random() * 2);
  const out: Omit<Package3D, "id">[] = [];
  for (let i = 0; i < n; i++) {
    const malicious = Math.random() < Math.min(0.22 + round * 0.06, 0.5);
    out.push({
      lane: [-0.8, 0, 0.8][Math.floor(Math.random() * 3)] ?? 0,
      z: 3.6 + Math.random() * 0.4,
      speed: 0.012 + Math.random() * 0.01 + round * 0.0035,
      malicious,
      kind: malicious
        ? (["secret", "dependency"] as const)[Math.floor(Math.random() * 2)] ?? "dependency"
        : "commit",
      caught: false,
    });
  }
  return out;
}

export default function Game() {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [phase, setPhase] = useState<"idle" | "playing" | "over">("idle");
  const [snap, setSnap] = useState<GameSnapshot>({ packages: [], score: 0, missed: 0, caught: 0, round: 1, timeLeft: ROUND_SECONDS });
  const nextId = useRef(1);
  const raf = useRef<number>(0);
  const lastSpawn = useRef(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const c = document.createElement("canvas");
      setWebgl(Boolean(c.getContext("webgl2") ?? c.getContext("webgl")));
    } catch {
      setWebgl(false);
    }
  }, []);

  const start = () => {
    setPhase("playing");
    setSnap({ packages: [], score: 0, missed: 0, caught: 0, round: 1, timeLeft: ROUND_SECONDS });
    lastSpawn.current = performance.now();
    // Bring the scoreboard and the whole game area into view.
    requestAnimationFrame(() => hudRef.current?.scrollIntoView({ block: "start" }));
  };

  const onCatch = useCallback((id: number) => {
    setSnap((s) => {
      const pkg = s.packages.find((p) => p.id === id);
      if (!pkg || pkg.caught) return s;
      const packages = s.packages.map((p) => (p.id === id ? { ...p, caught: true } : p));
      if (pkg.malicious) {
        return { ...s, packages, caught: s.caught + 1, score: s.score + 10 + s.round * 2 };
      }
      // caught a benign commit — pipeline hygiene penalty
      return { ...s, packages, caught: s.caught + 1, score: Math.max(0, s.score - 5) };
    });
  }, []);

  // game loop
  useEffect(() => {
    if (phase !== "playing") return;
    let lastT = performance.now();
    const loop = (t: number) => {
      const dt = t - lastT;
      lastT = t;
      setSnap((s) => {
        let packages = s.packages
          .map((p) => ({ ...p, z: p.z - p.speed * (dt / 16.67) }))
          .filter((p) => !(p.caught && p.z < -4.6));
        // spawn
        if (t - lastSpawn.current > 900 - s.round * 60) {
          lastSpawn.current = t;
          for (const np of spawnTick(s.round)) {
            packages = [...packages, { ...np, id: nextId.current++ }];
          }
        }
        // reach production?
        let missed = s.missed;
        let score = s.score;
        for (const p of packages) {
          if (!p.caught && p.z < PIPE_END) {
            if (p.malicious) {
              missed += 1;
              score = Math.max(0, score - 15);
            }
            packages = packages.map((x) => (x.id === p.id ? { ...x, caught: true, z: -4.8 } : x));
          }
        }
        const timeLeft = Math.max(0, s.timeLeft - dt / 1000);
        const round = timeLeft < ROUND_SECONDS / 3 ? 3 : timeLeft < ROUND_SECONDS * (2 / 3) ? 2 : 1;
        if (timeLeft <= 0) {
          setPhase("over");
          return { ...s, packages, missed, score, round, timeLeft: 0 };
        }
        return { packages, score, missed, caught: s.caught, round, timeLeft };
      });
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [phase]);

  const verdict = useMemo(() => {
    if (phase !== "over") return "";
    if (snap.missed === 0) return "Perfect defense — no malicious package reached production. Defense in depth works when every layer gets a turn.";
    if (snap.missed <= 2) return "A few threats slipped through. In the real pipeline, that is what the canary gate and monitoring layers are for — this game is layer one.";
    return "Several threats reached production. Notice the pattern: they arrived when you were busy elsewhere. Pipelines never blink — that is why the checks are automated.";
  }, [phase, snap.missed]);

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Pipeline Defense 3D</h1>
          <p className="text-sm text-[var(--dim)]">
            Catch the red packages (malicious dependencies and leaked secrets) before they reach production. Let the cyan commits pass.
          </p>
        </div>
        <Badge>React Three Fiber · supply-chain game</Badge>
      </header>

      <div ref={hudRef} className="flex scroll-mt-20 flex-wrap items-center gap-4">
        <button
          onClick={start}
          className="rounded-lg bg-[var(--primary)] px-5 py-2.5 font-semibold text-[#06222c] hover:brightness-110 cursor-pointer"
        >
          {phase === "idle" ? "Start round" : "Restart"}
        </button>
        <div className="flex gap-5 text-sm">
          <span>Score <strong className="text-[var(--primary)]">{snap.score}</strong></span>
          <span>Caught <strong className="text-[var(--primary)]">{snap.caught}</strong></span>
          <span>Missed <strong className={snap.missed > 0 ? "text-[var(--accent)]" : "text-[var(--dim)]"}>{snap.missed}</strong></span>
          <span>Round <strong>{snap.round}</strong>/3</span>
          <span>Time <strong className="text-[var(--primary)]">{snap.timeLeft.toFixed(0)}s</strong></span>
        </div>
      </div>

      <details open={phase !== "playing"} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm">
        <summary className="cursor-pointer font-semibold">How to play</summary>
        <ul className="mt-1 list-disc pl-5 text-[var(--dim)]">
          <li>Press Start round. Packages travel up the pipeline toward the production gate.</li>
          <li>Click or tap a <strong className="text-[#e36c5c]">red</strong> package to block it: 10 points plus a round bonus.</li>
          <li>Leave <strong className="text-[var(--primary)]">cyan</strong> commits alone: blocking one costs 5 points.</li>
          <li>A red package that reaches the gate costs 15 points. A game lasts {ROUND_SECONDS} seconds over 3 rounds, each faster than the last.</li>
        </ul>
      </details>

      <div ref={stageRef} className="relative overflow-hidden rounded-xl border border-[var(--border)]" style={{ height: "clamp(320px, calc(100dvh - 160px), 480px)" }}>
        {webgl === false ? (
          <FallbackUI onStart={start} phase={phase} score={snap.score} />
        ) : (
          <Suspense fallback={<div className="flex h-full items-center justify-center text-[var(--dim)]" role="status">Loading 3D scene…</div>}>
            <Scene snapshot={snap} onCatch={onCatch} />
          </Suspense>
        )}
        {phase === "over" && (
          <div className="absolute inset-0 flex items-center justify-center bg-[rgba(11,28,44,0.85)] p-6 text-center">
            <div>
              <div className="text-3xl font-extrabold text-[var(--primary)]">Score {snap.score}</div>
              <p className="mx-auto mt-3 max-w-md text-sm text-[var(--text)]">{verdict}</p>
              <button onClick={start} className="mt-5 rounded-lg bg-[var(--primary)] px-5 py-2.5 font-semibold text-[#06222c] cursor-pointer">
                Play again
              </button>
            </div>
          </div>
        )}
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">What this teaches</CardTitle></CardHeader>
        <CardContent className="text-sm text-[var(--dim)]">
          Every red package is a supply-chain threat — a dependency with a critical advisory, or a leaked credential riding a commit.
          The game is the human layer; the book's chapters build the machine layers around it: SCA gates (Chapter 4), secret scanning
          (Chapter 4), canary gates and rollback (Chapter 7), and monitoring (Chapter 8). WebGL context loss is handled without a page
          crash — if your GPU drops the context, the HUD and fallback stay alive.
        </CardContent>
      </Card>
    </div>
  );
}

const PIPE_END = -4.6;

function FallbackUI({ onStart, phase, score }: { onStart: () => void; phase: string; score: number }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="text-lg font-bold text-[var(--primary)]">3D is unavailable on this device</div>
      <p className="max-w-md text-sm text-[var(--dim)]">
        The portal never traps you: without WebGL the 3D scene degrades to this panel and the pipeline game pauses —
        the books, labs, sandbox, and quizzes all remain fully usable.
      </p>
      {phase === "idle" && (
        <button onClick={onStart} className="mt-2 rounded-lg bg-[var(--primary)] px-5 py-2.5 font-semibold text-[#06222c] cursor-pointer">
          Read the lesson instead
        </button>
      )}
      {score > 0 && <div className="text-sm">Last score: <strong>{score}</strong></div>}
    </div>
  );
}
