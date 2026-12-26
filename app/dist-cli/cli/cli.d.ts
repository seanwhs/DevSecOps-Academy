import type { PipelineRun } from "../engine/types.js";
export declare function parseArgs(argv: string[]): Record<string, string | boolean>;
export declare function stableJson(run: PipelineRun): string;
export declare function formatReport(run: PipelineRun): string;
export declare function explainGate(gate: string, req: {
    scenario: string;
    seed: number;
    policy: string;
    today?: string;
}): string;
export declare function main(argv: string[]): number;
