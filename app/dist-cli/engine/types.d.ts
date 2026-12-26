/**
 * PipelineForge — a deterministic DevSecOps pipeline simulator.
 * License: MIT (DevSecOps Academy ecosystem).
 *
 * Engine types: stages, findings, artifacts, policies, runs.
 * Pure logic only — no platform I/O. See tutorials/part-01.
 */
export type Severity = "info" | "low" | "medium" | "high" | "critical";
export type StageKind = "build" | "test" | "sast" | "sca" | "secrets" | "image-scan" | "sbom" | "deploy" | "monitor";
export type StageStatus = "passed" | "blocked" | "failed";
export type Verdict = "passed" | "blocked" | "failed";
export interface Artifact {
    name: string;
    digest: string;
    bytes: number;
}
export interface Finding {
    id: string;
    stage: StageKind;
    severity: Severity;
    title: string;
    detail: string;
    /** Whether the vulnerable path is actually exercised (SCA enrichment). */
    reachable?: boolean;
    /** Verified-active credential (secrets scanner). */
    verified?: boolean;
    rule?: string;
    suppressed?: boolean;
}
export interface StageResult {
    stage: StageKind;
    status: StageStatus;
    durationMs: number;
    artifacts: Artifact[];
    findings: Finding[];
    /** Human-readable trace for `explain` output. */
    trace: string[];
}
export interface PipelineRun {
    scenario: string;
    seed: number;
    effectiveSeed: number;
    policy: string;
    verdict: Verdict;
    stages: StageResult[];
    startedAt: string;
    summary: {
        totalDurationMs: number;
        findingsBySeverity: Record<Severity, number>;
        blockingFindingId: string | null;
    };
}
export interface Rng {
    next(): number;
    chance(p: number): boolean;
    pick<T>(items: readonly T[]): T;
    gauss(mean: number, sd: number): number;
}
export declare function mulberry32(seed: number): Rng;
export declare function fnv1a(input: string): string;
