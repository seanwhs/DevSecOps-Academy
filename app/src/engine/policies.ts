/**
 * Gate policies — security thresholds as configuration (tutorials/part-02).
 * "Policy as data, not as debate."
 */
import type { Finding, Severity, StageKind } from "./types.js";

export interface GatePolicy {
  secrets: { blockOnVerified: boolean };
  sca: { block: Severity[]; requireReachableForHigh: boolean };
  sast: { block: Severity[]; allowSuppressed: boolean };
  imageScan: { block: Severity[] };
  deploy: { requireCanaryGates: boolean; autoRollback: boolean };
}

export type PolicyProfile = "relaxed" | "standard" | "strict";

const ALL_BLOCKING: Severity[] = ["critical", "high", "medium"];

export const PROFILES: Record<PolicyProfile, GatePolicy> = {
  // Report mode: only live credentials stop the line.
  relaxed: {
    secrets: { blockOnVerified: true },
    sca: { block: ["critical"], requireReachableForHigh: false },
    sast: { block: [], allowSuppressed: true },
    imageScan: { block: ["critical"] },
    deploy: { requireCanaryGates: false, autoRollback: true },
  },
  // The book's recommended operating point (Chapter 5 threshold arithmetic).
  standard: {
    secrets: { blockOnVerified: true },
    sca: { block: ["critical", "high"], requireReachableForHigh: true },
    sast: { block: ["critical", "high"], allowSuppressed: true },
    imageScan: { block: ["critical", "high"] },
    deploy: { requireCanaryGates: true, autoRollback: true },
  },
  // Everything blocks — for regulated or brand-new pipelines proving themselves.
  strict: {
    secrets: { blockOnVerified: true },
    sca: { block: ALL_BLOCKING, requireReachableForHigh: false },
    sast: { block: ALL_BLOCKING, allowSuppressed: false },
    imageScan: { block: ALL_BLOCKING },
    deploy: { requireCanaryGates: true, autoRollback: true },
  },
};

export interface Exception {
  findingId: string;
  reason: string;
  owner: string;
  /** ISO date (inclusive). An exception without expiry is a type error. */
  expires: string;
}

/** Expired exceptions no longer exempt anything (injected `today`, ISO date). */
export function isExcepted(finding: Finding, exceptions: Exception[], today: string): boolean {
  return exceptions.some((e) => e.findingId === finding.id && e.expires >= today);
}

/** Pure gate evaluation for a scanner stage (tutorials/part-02). */
export function evaluateGate(
  stage: StageKind,
  findings: Finding[],
  policy: GatePolicy,
  exceptions: Exception[],
  today: string,
): { status: "passed" | "blocked"; blockingFindingId: string | null; trace: string[] } {
  const trace: string[] = [];
  const blockingSeverities = policy[stage === "image-scan" ? "imageScan" : (stage as "sca" | "sast")]?.block ?? [];
  for (const f of findings) {
    const excepted = isExcepted(f, exceptions, today);
    const suppressed = f.suppressed === true && policy.sast.allowSuppressed;
    const severityBlocks = blockingSeverities.includes(f.severity);
    const reachabilityExempt =
      policy.sca.requireReachableForHigh && f.severity === "high" && f.reachable === false;
    const secretsBlock =
      stage === "secrets" && policy.secrets.blockOnVerified && f.verified === true;

    const blocked = !excepted && !suppressed && (severityBlocks || secretsBlock) && !reachabilityExempt;
    trace.push(
      `${f.id} [${f.severity}${f.reachable === false ? ", unreachable" : ""}${excepted ? ", excepted" : ""}${suppressed ? ", suppressed" : ""}] -> ${blocked ? "BLOCKS" : "ok"}`,
    );
    if (blocked) return { status: "blocked", blockingFindingId: f.id, trace };
  }
  return { status: "passed", blockingFindingId: null, trace };
}
