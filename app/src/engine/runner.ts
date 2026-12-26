/**
 * Runner — executes scenario stages sequentially (tutorials/part-01).
 * Pure: time and randomness are injected. A blocked/failed stage stops the line.
 */
import type {
  Artifact, Finding, PipelineRun, Rng, Severity, StageKind, StageResult, Verdict,
} from "./types.js";
import { evaluateGate, type Exception, type GatePolicy } from "./policies.js";

export interface RunContext {
  scenario: string;
  seed: number;
  effectiveSeed: number;
  rng: Rng;
  /** ISO date, injected (exception expiry checks). */
  today: string;
  policy: GatePolicy;
  policyProfile: string;
  exceptions: Exception[];
  /** state shared across stages (flags, prior artifacts) */
  state: Map<string, unknown>;
}

export interface StageDefinition {
  kind: StageKind;
  name: string;
  /** Pure executor: produces findings + artifacts; duration is modeled. */
  execute(ctx: RunContext): { findings: Finding[]; artifacts?: Artifact[]; durationMs: number; trace?: string[] };
}

export interface RunOptions {
  scenario: string;
  seed: number;
  policyProfile: string;
  policy: GatePolicy;
  exceptions?: Exception[];
  today: string;
  stages: StageDefinition[];
}

const SEVERITIES: Severity[] = ["info", "low", "medium", "high", "critical"];

export function runStages(stages: StageDefinition[], ctx: RunContext): PipelineRun {
  const results: StageResult[] = [];
  let verdict: Verdict = "passed";
  let blockingFindingId: string | null = null;
  for (const stage of stages) {
    const out = stage.execute(ctx);
    // Gate evaluation is part of the stage boundary (policy-as-code).
    const gate = ["sast", "sca", "secrets", "image-scan"].includes(stage.kind)
      ? evaluateGate(stage.kind, out.findings, ctx.policy, ctx.exceptions, ctx.today)
      : { status: "passed" as const, blockingFindingId: null as string | null, trace: [] as string[] };
    const trace = [...(out.trace ?? []), ...gate.trace];
    // Scanner stages gate via policy; deploy/monitor findings (e.g. a rollback)
    // also stop the line with the finding id as the blocker.
    const deployBlocked = ["deploy", "monitor"].includes(stage.kind) && out.findings.length > 0;
    const status: StageResult["status"] =
      gate.status === "blocked" ? "blocked" : deployBlocked ? "blocked" : "passed";
    results.push({
      stage: stage.kind,
      status,
      durationMs: out.durationMs,
      artifacts: out.artifacts ?? [],
      findings: out.findings,
      trace,
    });
    if (status === "blocked") {
      verdict = "blocked";
      blockingFindingId = gate.blockingFindingId ?? out.findings[0]?.id ?? null;
      break;
    }
  }
  const bySeverity = Object.fromEntries(SEVERITIES.map((s) => [s, 0])) as Record<Severity, number>;
  for (const r of results) for (const f of r.findings) bySeverity[f.severity] += 1;
  const totalDurationMs = results.reduce((acc, r) => acc + r.durationMs, 0);
  return {
    scenario: ctx.scenario,
    seed: ctx.seed,
    effectiveSeed: ctx.effectiveSeed,
    policy: ctx.policyProfile,
    verdict,
    stages: results,
    startedAt: ctx.today,
    summary: { totalDurationMs, findingsBySeverity: bySeverity, blockingFindingId },
  };
}
