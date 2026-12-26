/**
 * Scenario registry + context factory (tutorials/part-01, part-03).
 * Eight scenarios map 1:1 to the Companion Workbook labs.
 */
import { mulberry32, fnv1a } from "./types.js";
import { runStages } from "./runner.js";
import { PROFILES } from "./policies.js";
import { scanSca } from "./scanners/sca.js";
import { scanSast, FLAW_SNIPPETS } from "./scanners/sast.js";
import { scanSecrets, scanHistory } from "./scanners/secrets.js";
const ARTIFACT = (name, content) => ({
    name,
    digest: fnv1a(content),
    bytes: content.length,
});
const BUILD_STAGES = [
    {
        kind: "build",
        name: "build",
        execute(ctx) {
            const ms = Math.round(800 + ctx.rng.next() * 400);
            return {
                findings: [],
                artifacts: [ARTIFACT("bundle.js", `${ctx.scenario}:${ctx.effectiveSeed}:bundle`)],
                durationMs: ms,
                trace: ["typecheck clean", "lockfile satisfied (npm ci contract)"],
            };
        },
    },
    {
        kind: "test",
        name: "test",
        execute(ctx) {
            const ms = Math.round(1400 + ctx.rng.next() * 900);
            const flaky = ctx.scenario === "flaky-tests";
            const trace = flaky
                ? ["unit: 1412 passed", "integration: 214 passed, 1 quarantined (clock-dependent)", "flaky rate: 1/20 runs"]
                : ["unit: 1412 passed", "integration: 214 passed (disposable postgres + redis)"];
            return { findings: [], artifacts: [ARTIFACT("coverage.json", `${ctx.scenario}:${ctx.effectiveSeed}`)], durationMs: ms, trace };
        },
    },
];
const SAST_STAGE = {
    kind: "sast",
    name: "sast",
    execute(ctx) {
        const findings = scanSast(ctx.rng, { extraSnippets: ctx.state.get("extraSnippets") });
        return { findings, durationMs: 380, trace: ["semgrep: 24 rules matched against diff"] };
    },
};
const SCA_STAGE = {
    kind: "sca",
    name: "sca",
    execute(ctx) {
        const graph = ctx.state.get("graph");
        if (!graph)
            return { findings: [], durationMs: 300, trace: ["no dependency graph in scenario — skipped"] };
        return { findings: scanSca(graph), durationMs: 320, trace: ["resolved lockfile graph", "matched advisory fixtures"] };
    },
};
const SECRETS_STAGE = {
    kind: "secrets",
    name: "secrets",
    execute(ctx) {
        if (ctx.state.get("plantedSecrets") !== true) {
            return { findings: [], durationMs: 240, trace: ["diff scan: no secrets found"] };
        }
        const findings = [...scanSecrets(ctx.rng)];
        if (ctx.state.get("historyScan") === true)
            findings.push(...scanHistory());
        return { findings, durationMs: 260, trace: ["diff scan + history scan (trufflehog-modeled)"] };
    },
};
const IMAGE_STAGE = {
    kind: "image-scan",
    name: "image-scan",
    execute(ctx) {
        const drift = ctx.scenario === "snowflake-env";
        const findings = drift
            ? [
                {
                    id: "IMG-DRIFT-001",
                    stage: "image-scan",
                    severity: "high",
                    title: "Staging image rebuilt from unpinned base (drift)",
                    detail: "Base image tag floats (latest): the environment no longer matches its declaration. Pin by digest and re-provision.",
                    rule: "iac.pin-base",
                },
                {
                    id: "IMG-DRIFT-002",
                    stage: "image-scan",
                    severity: "critical",
                    title: "Database port 5432 open to 0.0.0.0/0",
                    detail: "Security group module default drifted. Fix with explicit CIDR allowlist variable + Checkov policy gate.",
                    rule: "iac.public-db-port",
                },
            ]
            : [];
        return {
            findings,
            artifacts: [ARTIFACT("image.tar", `${ctx.scenario}:${ctx.effectiveSeed}:image`)],
            durationMs: 420,
            trace: drift ? ["trivy-modeled scan", "iac drift detected"] : ["trivy-modeled scan: no criticals"],
        };
    },
};
const SBOM_STAGE = {
    kind: "sbom",
    name: "sbom",
    execute(ctx) {
        const graph = ctx.state.get("graph");
        const components = graph ? graph.packages.map((p) => `${p.name}@${p.version}`) : ["runtime-only"];
        const sbom = JSON.stringify({ format: "CycloneDX", components }, null, 2);
        return {
            findings: [],
            artifacts: [{ ...ARTIFACT("sbom.cdx.json", sbom), bytes: sbom.length }],
            durationMs: 150,
            trace: [`cyclonedx: ${components.length} components archived`],
        };
    },
};
function deployStage(opts) {
    return {
        kind: "deploy",
        name: "deploy",
        execute(_ctx) {
            const trace = [];
            const findings = [];
            if (opts.canary) {
                trace.push("canary 1% exposed", "error-rate gate flat", "p99 latency gate flat");
                if (opts.businessGateDrift) {
                    trace.push("settlement-delta gate: +2σ threshold crossed at minute 11");
                    trace.push("automatic rollback fired; humans notified, not consulted");
                    findings.push({
                        id: "DEPLOY-ROLLBACK-001",
                        stage: "deploy",
                        severity: "high",
                        title: "Canary rollback: settlement delta crossed +2σ",
                        detail: "Technical metrics flat; business gate (net settlement delta per merchant) caught a success-shaped failure (double-charge on partial batch retry). Rollback automatic at minute 11.",
                        rule: "deploy.business-gate",
                    });
                }
                if (!opts.canary)
                    trace.push("canary skipped (relaxed policy)");
            }
            else if (opts.telemetryMissing) {
                trace.push("deployed without canary gates — policy violation");
                findings.push({
                    id: "DEPLOY-TELEMETRY-001",
                    stage: "deploy",
                    severity: "high",
                    title: "Deployment lacks telemetry for SLO burn detection",
                    detail: "No request-outcome metric wired: SLO burn alerts cannot fire. Add outcome metric + trace correlation before next deploy.",
                    rule: "deploy.telemetry",
                });
            }
            else {
                trace.push("canary 1% (10m) → 25% (30m) → 100%", "all gates flat", "promoted");
            }
            return { findings, durationMs: opts.canary ? 600 : 300, trace };
        },
    };
}
function monitorStage(opts) {
    return {
        kind: "monitor",
        name: "monitor",
        execute(_ctx) {
            const findings = opts.burn
                ? [
                    {
                        id: "MON-BURN-001",
                        stage: "monitor",
                        severity: "medium",
                        title: "Error budget burning at 3.2× (6h window)",
                        detail: "Chronic erosion, not an emergency: ticket with owner and 30-day SLA. Page only at 14.4× (5m AND 1h) or 3× (6h AND 1d).",
                        rule: "slo.burn-rate",
                    },
                ]
                : [];
            return { findings, durationMs: 120, trace: opts.burn ? ["budget remaining: 62%"] : ["budget remaining: 96%"] };
        },
    };
}
const FIRST_GRAPH = {
    packages: [
        { name: "express", version: "4.19.2", direct: true },
        { name: "lodash", version: "4.17.15", direct: true },
        { name: "got", version: "11.8.2", direct: false },
        { name: "json5", version: "2.2.2", direct: false },
    ],
    calls: { lodash: [], got: [], express: ["router"] },
};
const SUPPLY_GRAPH = {
    packages: [
        { name: "libx-demo", version: "2.0.2", direct: true },
        { name: "lodash", version: "4.17.21", direct: true },
        { name: "qs", version: "6.9.7", direct: false },
    ],
    calls: { "libx-demo": ["deserialize"], lodash: ["zipObjectDeep"] },
};
export const SCENARIOS = [
    {
        id: "first-pipeline",
        title: "First pipeline",
        description: "Stages, gates, artifacts, and a threshold flip. Chapter 1.",
        teaches: "stages, gates, artifacts",
        chapter: "1",
        stages: [...BUILD_STAGES, SAST_STAGE, SCA_STAGE, SECRETS_STAGE, SBOM_STAGE],
        graph: FIRST_GRAPH,
    },
    {
        id: "flaky-tests",
        title: "Flaky test debt",
        description: "Quarantine, clock injection, and the retry trap. Chapter 3.",
        teaches: "determinism, quarantine",
        chapter: "3",
        stages: [...BUILD_STAGES, SAST_STAGE],
    },
    {
        id: "supply-chain",
        title: "Supply chain",
        description: "SCA advisories with reachability, SBOM, verified secrets. Chapter 4.",
        teaches: "SCA, SBOM, secrets",
        chapter: "4",
        stages: [...BUILD_STAGES, SCA_STAGE, SECRETS_STAGE, SBOM_STAGE],
        graph: SUPPLY_GRAPH,
        plantedSecrets: true,
        historyScan: true,
    },
    {
        id: "scanner-noise",
        title: "Scanner noise",
        description: "True positives among tuning candidates; suppression audit. Chapter 5.",
        teaches: "precision/recall, suppression audit",
        chapter: "5",
        stages: [...BUILD_STAGES, SAST_STAGE, SECRETS_STAGE],
        extraSnippets: FLAW_SNIPPETS.map((s) => s.id),
        plantedSecrets: true,
    },
    {
        id: "snowflake-env",
        title: "Snowflake environment",
        description: "IaC drift: unpinned base, public database port. Chapter 6.",
        teaches: "IaC drift, rebuild discipline",
        chapter: "6",
        stages: [...BUILD_STAGES, IMAGE_STAGE, SBOM_STAGE],
        graph: FIRST_GRAPH,
    },
    {
        id: "undead-rollback",
        title: "Undead rollback",
        description: "Canary gates catch a success-shaped failure; automatic rollback. Chapter 7.",
        teaches: "canary gates, rehearsed rollback",
        chapter: "7",
        stages: [...BUILD_STAGES, SAST_STAGE, deployStage({ canary: true, businessGateDrift: true, telemetryMissing: false })],
        graph: FIRST_GRAPH,
    },
    {
        id: "blind-ops",
        title: "Blind operations",
        description: "Deploy without telemetry; SLO burn invisible. Chapter 8.",
        teaches: "telemetry, SLO burn",
        chapter: "8",
        stages: [...BUILD_STAGES, deployStage({ canary: false, businessGateDrift: false, telemetryMissing: true }), monitorStage({ burn: true })],
    },
    {
        id: "audit-week",
        title: "Audit week",
        description: "Assemble the evidence pack: approvals, scans, SBOM, drill report. Chapter 9.",
        teaches: "evidence generation",
        chapter: "9",
        stages: [...BUILD_STAGES, SAST_STAGE, SCA_STAGE, SECRETS_STAGE, SBOM_STAGE, deployStage({ canary: true, businessGateDrift: false, telemetryMissing: false }), monitorStage({ burn: false })],
        graph: FIRST_GRAPH,
    },
];
export function getScenario(id) {
    const s = SCENARIOS.find((x) => x.id === id);
    if (!s)
        throw new Error(`Unknown scenario: ${id}. Run 'scenarios' to list.`);
    return s;
}
export function executeRun(req) {
    const scenario = getScenario(req.scenario);
    const policy = PROFILES[req.policyProfile];
    const effectiveSeed = parseInt(fnv1a(scenario.id), 16) ^ (req.seed >>> 0);
    const ctx = {
        scenario: scenario.id,
        seed: req.seed,
        effectiveSeed,
        rng: mulberry32(effectiveSeed),
        today: req.today ?? "2026-01-15",
        policy,
        policyProfile: req.policyProfile,
        exceptions: [],
        state: new Map([
            ["graph", scenario.graph],
            ["extraSnippets", scenario.extraSnippets],
            ["plantedSecrets", scenario.plantedSecrets ?? false],
            ["historyScan", scenario.historyScan ?? false],
        ]),
    };
    return runStages(scenario.stages, ctx);
}
