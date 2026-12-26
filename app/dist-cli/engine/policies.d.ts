/**
 * Gate policies — security thresholds as configuration (tutorials/part-02).
 * "Policy as data, not as debate."
 */
import type { Finding, Severity, StageKind } from "./types.js";
export interface GatePolicy {
    secrets: {
        blockOnVerified: boolean;
    };
    sca: {
        block: Severity[];
        requireReachableForHigh: boolean;
    };
    sast: {
        block: Severity[];
        allowSuppressed: boolean;
    };
    imageScan: {
        block: Severity[];
    };
    deploy: {
        requireCanaryGates: boolean;
        autoRollback: boolean;
    };
}
export type PolicyProfile = "relaxed" | "standard" | "strict";
export declare const PROFILES: Record<PolicyProfile, GatePolicy>;
export interface Exception {
    findingId: string;
    reason: string;
    owner: string;
    /** ISO date (inclusive). An exception without expiry is a type error. */
    expires: string;
}
/** Expired exceptions no longer exempt anything (injected `today`, ISO date). */
export declare function isExcepted(finding: Finding, exceptions: Exception[], today: string): boolean;
/** Pure gate evaluation for a scanner stage (tutorials/part-02). */
export declare function evaluateGate(stage: StageKind, findings: Finding[], policy: GatePolicy, exceptions: Exception[], today: string): {
    status: "passed" | "blocked";
    blockingFindingId: string | null;
    trace: string[];
};
