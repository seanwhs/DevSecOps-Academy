// Live Demo — sandboxed iframe embed of the PipelineForge web bundle.
import { useRef, useState } from "react";
import { Badge, Card, CardContent, CardHeader, CardTitle } from "../components/ui";

const SANDBOX_ATTRS =
  "allow-scripts allow-same-origin allow-forms" as const;

export default function LiveDemo() {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [fullscreen, setFullscreen] = useState(false);

  const reset = () => {
    frameRef.current?.contentWindow?.postMessage({ type: "pipelineforge:reset" }, "*");
  };

  const toggleFullscreen = () => {
    setFullscreen((f) => !f);
  };

  return (
    // Full screen covers the whole page, toolbar included, so the exit button stays clickable.
    // Only class names change, so the iframe is not reloaded.
    <div className={fullscreen ? "fixed inset-0 z-50 space-y-4 overflow-auto bg-[#0b1c2c] p-4" : "space-y-4"}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Live Demo — PipelineForge sandbox</h1>
          <p className="text-sm text-[var(--dim)]">
            The reference application runs fully client-side: deterministic by seed, persisted in your browser (IndexedDB), never sent anywhere.
          </p>
        </div>
        <Badge>client-side sandbox</Badge>
      </header>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={reset}
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-2)] cursor-pointer"
        >
          Reset / Sandbox State
        </button>
        <a
          href="https://github.com/" // replaced at build time by repo links in README; opens tutorial index below instead
          onClick={(e) => {
            e.preventDefault();
            window.location.href = `${import.meta.env.BASE_URL}library/tutorials`;
          }}
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-2)]"
        >
          View Source / Open Tutorial Step
        </a>
        <button
          onClick={toggleFullscreen}
          aria-pressed={fullscreen}
          className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-semibold hover:bg-[var(--surface-2)] cursor-pointer"
        >
          {fullscreen ? "Exit full screen" : "Full-screen"}
        </button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm text-[var(--dim)]">
            Embedded application · app/ bundle · relative asset base · offline-capable
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-lg border border-[var(--border)]">
            <iframe
              ref={frameRef}
              title="PipelineForge embedded application"
              src={`${import.meta.env.BASE_URL}app/index.html`}
              sandbox={SANDBOX_ATTRS}
              className="h-[640px] w-full bg-[#0b1c2c]"
              onLoad={() => {
                // surface the offline banner state inside the sandbox (it handles itself too)
                frameRef.current?.contentWindow?.postMessage({ type: "pipelineforge:ping" }, "*");
              }}
            />
          </div>
          <p className="mt-3 text-xs text-[var(--dim)]">
            The iframe is sandboxed (<code className="text-[var(--primary)]">allow-scripts allow-same-origin allow-forms</code>) with no
            network access — when you are offline it still runs, showing “Running in client-side sandbox mode”.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
