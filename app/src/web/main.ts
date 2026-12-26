/**
 * Browser sandbox entry (tutorials/part-07). Same engine as the CLI;
 * persistence via the Part 6 storage adapter; portal bridge via postMessage.
 */
import { executeRun, SCENARIOS } from "../engine/scenarios.js";
import { formatReport } from "../cli/cli.js";
import type { PipelineRun } from "../engine/types.js";
import { createStorage, type StorageAdapter } from "../storage/index.js";

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const adapter: StorageAdapter = createStorage();

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function populateScenarios(): void {
  const select = $("scenario");
  select.innerHTML = SCENARIOS.map(
    (s) => `<option value="${s.id}">${escapeHtml(s.title)} — ${escapeHtml(s.teaches)}</option>`,
  ).join("");
}

function renderRun(run: PipelineRun): void {
  const verdict = $("verdict");
  verdict.className = `verdict ${run.verdict}`;
  const blocked = run.summary.blockingFindingId;
  verdict.textContent =
    run.verdict === "passed"
      ? `PASSED — ${run.stages.length} stages green in ${run.summary.totalDurationMs}ms`
      : `${run.verdict.toUpperCase()} — gate stopped the line${blocked ? ` (blocked by ${blocked})` : ""}`;

  const tbody = $("stages").querySelector("tbody") as HTMLElement;
  tbody.innerHTML = run.stages
    .map(
      (s) => `<tr>
        <td class="mono">${s.stage}</td>
        <td class="st ${s.status}">${s.status}</td>
        <td>${s.durationMs}ms</td>
        <td class="mono">${s.artifacts.map((a) => `${a.name}@${a.digest}`).join("<br>") || "—"}</td>
        <td>${s.findings.length}</td>
      </tr>`,
    )
    .join("");

  const findings = run.stages.flatMap((s) => s.findings);
  $("findings").innerHTML = findings.length
    ? `<strong>Findings</strong><ul>${findings
        .map((f) => `<li><span class="sev ${f.severity}">${f.severity.toUpperCase()}</span>${escapeHtml(f.title)}<br><span style="color:var(--dim)">${escapeHtml(f.detail)}</span></li>`)
        .join("")}</ul>`
    : "";
}

async function renderHistory(): Promise<void> {
  const runs = await adapter.listRuns(8);
  $("history").innerHTML = runs.length
    ? `<strong>Recent runs</strong> (${escapeHtml(adapter.kind)} storage)<br>${runs
        .map((r) => `<span class="mono">${r.startedAt} · ${escapeHtml(r.scenario)} · seed ${r.seed} · ${r.verdict}</span>`)
        .join("<br>")}`
    : "";
}

async function runScenario(): Promise<void> {
  const scenario = ($("scenario") as HTMLSelectElement).value;
  const seed = Number(($("seed") as HTMLInputElement).value || "42");
  const policy = ($("policy") as HTMLSelectElement).value as "relaxed" | "standard" | "strict";
  const run = executeRun({ scenario, seed, policyProfile: policy });
  await adapter.saveRun(run);
  renderRun(run);
  void renderHistory();
}

async function resetState(): Promise<void> {
  await adapter.clear();
  $("verdict").className = "verdict";
  ($("stages").querySelector("tbody") as HTMLElement).innerHTML = "";
  $("findings").innerHTML = "";
  await renderHistory();
}

function updateOfflineBanner(): void {
  $("offline-banner").classList.toggle("visible", navigator.onLine === false);
}

// Portal bridge (tutorials/part-07): reset / run without iframe coupling.
window.addEventListener("message", (ev: MessageEvent) => {
  const data = ev.data as { type?: string; scenario?: string; seed?: number } | null;
  if (!data || typeof data.type !== "string") return;
  if (data.type === "pipelineforge:reset") void resetState();
  if (data.type === "pipelineforge:run") {
    if (data.scenario) ($("scenario") as HTMLSelectElement).value = data.scenario;
    if (typeof data.seed === "number") ($("seed") as HTMLInputElement).value = String(data.seed);
    void runScenario();
  }
});

$("run").addEventListener("click", () => void runScenario());
$("reset").addEventListener("click", () => void resetState());
window.addEventListener("online", updateOfflineBanner);
window.addEventListener("offline", updateOfflineBanner);

populateScenarios();
updateOfflineBanner();
void renderHistory();
void formatReport; // exported for parity checks (CLI/sandbox identical formatter)
