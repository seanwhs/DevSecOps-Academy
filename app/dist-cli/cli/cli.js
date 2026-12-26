/**
 * PipelineForge CLI (tutorials/part-05). Zero runtime dependencies.
 * Commands: run | scenarios | explain
 * Exit codes: 0 passed; 1 blocked/failed; 2 usage error.
 */
import fs from "fs";
import { executeRun, SCENARIOS, getScenario } from "../engine/scenarios.js";
function usage() {
    return [
        "pipelineforge — deterministic DevSecOps pipeline simulator",
        "",
        "Usage:",
        "  pipelineforge run --scenario <id> [--seed 42] [--policy relaxed|standard|strict] [--json] [--out file] [--today YYYY-MM-DD]",
        "  pipelineforge scenarios",
        "  pipelineforge explain gate:<sast|sca|secrets|image-scan> --scenario <id> [--seed 42] [--policy <profile>]",
        "",
        "Exit codes: 0 passed · 1 blocked/failed · 2 usage error",
    ].join("\n");
}
export function parseArgs(argv) {
    const out = {};
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i] ?? "";
        if (a.startsWith("--")) {
            const key = a.slice(2);
            if (key === "json") {
                out[key] = true;
                continue;
            }
            const val = argv[i + 1];
            if (val === undefined || val.startsWith("--")) {
                out[key] = "true";
                continue;
            }
            out[key] = val;
            i += 1;
        }
    }
    return out;
}
export function stableJson(run) {
    // Fixed key order so hashes are meaningful (tutorials/part-05).
    return JSON.stringify({
        scenario: run.scenario,
        seed: run.seed,
        effectiveSeed: run.effectiveSeed,
        policy: run.policy,
        verdict: run.verdict,
        startedAt: run.startedAt,
        summary: run.summary,
        stages: run.stages.map((s) => ({
            stage: s.stage,
            status: s.status,
            durationMs: s.durationMs,
            artifacts: s.artifacts,
            findings: s.findings,
            trace: s.trace,
        })),
    }, null, 2);
}
export function formatReport(run) {
    const lines = [];
    lines.push(`PipelineForge — scenario '${run.scenario}' · seed ${run.seed} · policy ${run.policy}`);
    lines.push("");
    for (const s of run.stages) {
        const mark = s.status === "passed" ? "✓" : s.status === "blocked" ? "✗" : "!";
        lines.push(`${mark} ${s.stage.padEnd(12)} ${s.status.padEnd(8)} ${String(s.durationMs).padStart(5)}ms  ${s.artifacts.map((a) => `${a.name}@${a.digest}`).join(", ")}`);
        for (const t of s.trace)
            lines.push(`      · ${t}`);
        for (const f of s.findings) {
            lines.push(`      [${f.severity.toUpperCase()}] ${f.id}: ${f.title}`);
        }
    }
    lines.push("");
    lines.push(`Verdict: ${run.verdict.toUpperCase()}${run.summary.blockingFindingId ? ` (gate blocked by ${run.summary.blockingFindingId})` : ""} · total ${run.summary.totalDurationMs}ms`);
    return lines.join("\n");
}
export function explainGate(gate, req) {
    const run = executeRun({ scenario: req.scenario, seed: req.seed, policyProfile: req.policy, today: req.today });
    const stage = run.stages.find((s) => s.stage === gate.replace("gate:", ""));
    if (!stage)
        return `No stage '${gate}' in this run (verdict: ${run.verdict}). Stages executed: ${run.stages.map((s) => s.stage).join(", ")}`;
    const lines = [`Gate trace for ${gate} (scenario ${run.scenario}, seed ${run.seed}, policy ${run.policy}):`];
    if (stage.findings.length === 0)
        lines.push("  no findings — gate trivially passed");
    for (const t of stage.trace)
        lines.push(`  ${t}`);
    lines.push(`  stage status: ${stage.status}`);
    return lines.join("\n");
}
export function main(argv) {
    const [cmd, ...rest] = argv;
    if (!cmd || cmd === "help" || cmd === "--help") {
        console.log(usage());
        return 0;
    }
    if (cmd === "scenarios") {
        console.log("Available scenarios:");
        for (const s of SCENARIOS)
            console.log(`  ${s.id.padEnd(16)} ${s.title.padEnd(20)} teaches: ${s.teaches} (book ch. ${s.chapter})`);
        return 0;
    }
    if (cmd === "run") {
        const opts = parseArgs(rest);
        const scenario = String(opts.scenario ?? "");
        if (!scenario) {
            console.error("Missing --scenario. " + usage());
            return 2;
        }
        try {
            getScenario(scenario);
        }
        catch (e) {
            console.error(e.message);
            return 2;
        }
        const seed = Number(opts.seed ?? 42);
        if (!Number.isFinite(seed)) {
            console.error("--seed must be a number");
            return 2;
        }
        const policy = String(opts.policy ?? "standard");
        if (!["relaxed", "standard", "strict"].includes(policy)) {
            console.error("--policy must be relaxed|standard|strict");
            return 2;
        }
        const run = executeRun({ scenario, seed, policyProfile: policy, today: opts.today ? String(opts.today) : undefined });
        const json = opts.json === true;
        const text = json ? stableJson(run) : formatReport(run);
        if (opts.out) {
            fs.writeFileSync(String(opts.out), text);
            console.log(`wrote ${String(opts.out)}`);
        }
        else {
            console.log(text);
        }
        return run.verdict === "passed" ? 0 : 1;
    }
    if (cmd === "explain") {
        const opts = parseArgs(rest);
        const gate = String(rest[0] ?? opts.gate ?? "");
        if (!gate.startsWith("gate:")) {
            console.error("Usage: explain gate:<stage> --scenario <id>");
            return 2;
        }
        const scenario = String(opts.scenario ?? "");
        if (!scenario) {
            console.error("Missing --scenario");
            return 2;
        }
        console.log(explainGate(gate, { scenario, seed: Number(opts.seed ?? 42), policy: String(opts.policy ?? "standard") }));
        return 0;
    }
    console.error(`Unknown command '${cmd}'.\n` + usage());
    return 2;
}
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("/cli.js") || process.argv[1]?.endsWith("cli.mjs")) {
    process.exit(main(process.argv.slice(2)));
}
