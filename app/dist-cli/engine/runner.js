import { evaluateGate } from "./policies.js";
const SEVERITIES = ["info", "low", "medium", "high", "critical"];
export function runStages(stages, ctx) {
    const results = [];
    let verdict = "passed";
    let blockingFindingId = null;
    for (const stage of stages) {
        const out = stage.execute(ctx);
        // Gate evaluation is part of the stage boundary (policy-as-code).
        const gate = ["sast", "sca", "secrets", "image-scan"].includes(stage.kind)
            ? evaluateGate(stage.kind, out.findings, ctx.policy, ctx.exceptions, ctx.today)
            : { status: "passed", blockingFindingId: null, trace: [] };
        const trace = [...(out.trace ?? []), ...gate.trace];
        // Scanner stages gate via policy; deploy/monitor findings (e.g. a rollback)
        // also stop the line with the finding id as the blocker.
        const deployBlocked = ["deploy", "monitor"].includes(stage.kind) && out.findings.length > 0;
        const status = gate.status === "blocked" ? "blocked" : deployBlocked ? "blocked" : "passed";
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
    const bySeverity = Object.fromEntries(SEVERITIES.map((s) => [s, 0]));
    for (const r of results)
        for (const f of r.findings)
            bySeverity[f.severity] += 1;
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
