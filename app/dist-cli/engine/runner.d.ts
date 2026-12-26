/**
 * Runner — executes scenario stages sequentially (tutorials/part-01).
 * Pure: time and randomness are injected. A blocked/failed stage stops the line.
 */
import type { Artifact, Finding, PipelineRun, Rng, StageKind } from "./types.js";
import { type Exception, type GatePolicy } from "./policies.js";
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
    execute(ctx: RunContext): {
        findings: Finding[];
        artifacts?: Artifact[];
        durationMs: number;
        trace?: string[];
    };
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
export declare function runStages(stages: StageDefinition[], ctx: RunContext): PipelineRun;
