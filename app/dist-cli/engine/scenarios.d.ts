import type { PipelineRun } from "./types.js";
import type { StageDefinition } from "./runner.js";
import { type PolicyProfile } from "./policies.js";
import { type DependencyGraph } from "./scanners/sca.js";
export interface Scenario {
    id: string;
    title: string;
    description: string;
    teaches: string;
    chapter: string;
    stages: StageDefinition[];
    /** Dependency graph for SCA scenarios. */
    graph?: DependencyGraph;
    /** Extra SAST snippets present in this scenario (beyond the shared set). */
    extraSnippets?: string[];
    /** Whether the planted-secrets fixture is present in this scenario. */
    plantedSecrets?: boolean;
    /** Whether history secret scan runs. */
    historyScan?: boolean;
}
export declare const SCENARIOS: Scenario[];
export declare function getScenario(id: string): Scenario;
export interface RunRequest {
    scenario: string;
    seed: number;
    policyProfile: PolicyProfile;
    today?: string;
}
export declare function executeRun(req: RunRequest): PipelineRun;
