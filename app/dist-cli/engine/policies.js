const ALL_BLOCKING = ["critical", "high", "medium"];
export const PROFILES = {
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
/** Expired exceptions no longer exempt anything (injected `today`, ISO date). */
export function isExcepted(finding, exceptions, today) {
    return exceptions.some((e) => e.findingId === finding.id && e.expires >= today);
}
/** Pure gate evaluation for a scanner stage (tutorials/part-02). */
export function evaluateGate(stage, findings, policy, exceptions, today) {
    const trace = [];
    const blockingSeverities = policy[stage === "image-scan" ? "imageScan" : stage]?.block ?? [];
    for (const f of findings) {
        const excepted = isExcepted(f, exceptions, today);
        const suppressed = f.suppressed === true && policy.sast.allowSuppressed;
        const severityBlocks = blockingSeverities.includes(f.severity);
        const reachabilityExempt = policy.sca.requireReachableForHigh && f.severity === "high" && f.reachable === false;
        const secretsBlock = stage === "secrets" && policy.secrets.blockOnVerified && f.verified === true;
        const blocked = !excepted && !suppressed && (severityBlocks || secretsBlock) && !reachabilityExempt;
        trace.push(`${f.id} [${f.severity}${f.reachable === false ? ", unreachable" : ""}${excepted ? ", excepted" : ""}${suppressed ? ", suppressed" : ""}] -> ${blocked ? "BLOCKS" : "ok"}`);
        if (blocked)
            return { status: "blocked", blockingFindingId: f.id, trace };
    }
    return { status: "passed", blockingFindingId: null, trace };
}
