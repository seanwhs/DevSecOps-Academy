/**
 * Engine tests: determinism, digest, runner short-circuit, policies, scanners.
 * Deterministic teardown throughout (tutorials/part-08).
 */
import { describe, expect, it } from "vitest";
import { fnv1a, mulberry32, type Finding } from "../src/engine/types.js";
import { PROFILES, evaluateGate, isExcepted } from "../src/engine/policies.js";
import { executeRun, getScenario, SCENARIOS } from "../src/engine/scenarios.js";
import { stableJson } from "../src/cli/cli.js";
import { MemoryAdapter } from "../src/storage/index.js";

describe("digest + rng determinism", () => {
  it("fnv1a is stable and 8-hex", () => {
    expect(fnv1a("supply-chain")).toBe(fnv1a("supply-chain"));
    expect(fnv1a("supply-chain")).toMatch(/^[0-9a-f]{8}$/);
    expect(fnv1a("supply-chain")).not.toBe(fnv1a("first-pipeline"));
  });

  it("mulberry32 reproduces sequences from the same seed", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const seqA = Array.from({ length: 100 }, () => a.next());
    const seqB = Array.from({ length: 100 }, () => b.next());
    expect(seqA).toEqual(seqB);
  });

  it("different seeds diverge", () => {
    const a = mulberry32(1).next();
    const b = mulberry32(2).next();
    expect(a).not.toBe(b);
  });

  it("chance(0.7) lands near 70% over 10k draws", () => {
    const rng = mulberry32(1234);
    const hits = Array.from({ length: 10000 }, () => rng.chance(0.7)).filter(Boolean).length;
    expect(hits).toBeGreaterThan(6800);
    expect(hits).toBeLessThan(7200);
  });

  it("gauss(0,1) has plausible mean and sd", () => {
    const rng = mulberry32(77);
    const xs = Array.from({ length: 10000 }, () => rng.gauss(0, 1));
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
    expect(Math.abs(mean)).toBeLessThan(0.05);
    expect(Math.abs(sd - 1)).toBeLessThan(0.1);
  });
});

describe("scenario registry", () => {
  it("exposes the eight workbook scenarios", () => {
    expect(SCENARIOS.map((s) => s.id).sort()).toEqual(
      [
        "audit-week", "blind-ops", "first-pipeline", "flaky-tests",
        "scanner-noise", "snowflake-env", "supply-chain", "undead-rollback",
      ].sort(),
    );
  });

  it("throws a helpful error for unknown scenarios", () => {
    expect(() => getScenario("nope")).toThrow(/Unknown scenario/);
  });
});

describe("run determinism (CLI-contract level)", () => {
  it("same scenario+seed+policy produce byte-identical JSON", () => {
    const a = stableJson(executeRun({ scenario: "supply-chain", seed: 42, policyProfile: "standard" }));
    const b = stableJson(executeRun({ scenario: "supply-chain", seed: 42, policyProfile: "standard" }));
    expect(a).toBe(b);
  });

  it("different seeds differ", () => {
    const a = stableJson(executeRun({ scenario: "first-pipeline", seed: 7, policyProfile: "standard" }));
    const b = stableJson(executeRun({ scenario: "first-pipeline", seed: 99, policyProfile: "standard" }));
    expect(a).not.toBe(b);
  });

  it("first-pipeline passes under standard policy with seed 42", () => {
    const run = executeRun({ scenario: "first-pipeline", seed: 42, policyProfile: "standard" });
    expect(run.verdict).toBe("passed");
    expect(run.stages.length).toBeGreaterThanOrEqual(5);
    expect(run.summary.findingsBySeverity).toBeDefined();
  });

  it("supply-chain blocks on its reachable critical under every profile", () => {
    for (const policy of ["relaxed", "standard", "strict"] as const) {
      const run = executeRun({ scenario: "supply-chain", seed: 42, policyProfile: policy });
      expect(run.verdict).toBe("blocked");
      expect(run.summary.blockingFindingId).toBe("SCA-GHSA-mq6q-9m4h-x9p1-libx-demo");
    }
  });

  it("policy profiles differ on the unreachable high: first-pipeline passes standard, blocks strict", () => {
    const relaxed = executeRun({ scenario: "first-pipeline", seed: 42, policyProfile: "relaxed" });
    const standard = executeRun({ scenario: "first-pipeline", seed: 42, policyProfile: "standard" });
    const strict = executeRun({ scenario: "first-pipeline", seed: 42, policyProfile: "strict" });
    expect(relaxed.verdict).toBe("passed");
    expect(standard.verdict).toBe("passed"); // high finding unreachable -> reachability exemption
    expect(strict.verdict).toBe("blocked");  // strict disables the reachability exemption
  });

  it("undead-rollback reaches the deploy stage and reports rollback finding", () => {
    const run = executeRun({ scenario: "undead-rollback", seed: 42, policyProfile: "standard" });
    const deploy = run.stages.find((s) => s.stage === "deploy");
    expect(deploy).toBeDefined();
    const rollback = deploy?.findings.find((f) => f.id === "DEPLOY-ROLLBACK-001");
    expect(rollback).toBeDefined();
    expect(deploy?.trace.some((t) => t.includes("automatic rollback"))).toBe(true);
  });

  it("snowflake-env carries the two IaC drift findings", () => {
    const run = executeRun({ scenario: "snowflake-env", seed: 42, policyProfile: "strict" });
    const img = run.stages.find((s) => s.stage === "image-scan");
    const ids = img?.findings.map((f) => f.id) ?? [];
    expect(ids).toContain("IMG-DRIFT-001");
    expect(ids).toContain("IMG-DRIFT-002");
    expect(run.verdict).toBe("blocked"); // critical drift blocks under strict
  });
});

describe("gate evaluation", () => {
  const today = "2026-01-15";
  const finding = (over: Partial<Finding> = {}): Finding => ({
    id: "SCA-test-1",
    stage: "sca",
    severity: "high",
    title: "t",
    detail: "d",
    ...over,
  });

  it("blocks a high finding under standard policy", () => {
    const gate = evaluateGate("sca", [finding()], PROFILES.standard, [], today);
    expect(gate.status).toBe("blocked");
    expect(gate.blockingFindingId).toBe("SCA-test-1");
  });

  it("reachability exempts high findings when policy requires it", () => {
    const gate = evaluateGate("sca", [finding({ reachable: false })], PROFILES.standard, [], today);
    expect(gate.status).toBe("passed");
  });

  it("valid exceptions exempt; expired ones do not", () => {
    const f = finding({ id: "SCA-x" });
    const valid = [{ findingId: "SCA-x", reason: "r", owner: "o", expires: "2026-06-01" }];
    const expired = [{ findingId: "SCA-x", reason: "r", owner: "o", expires: "2026-01-01" }];
    expect(evaluateGate("sca", [f], PROFILES.strict, valid, today).status).toBe("passed");
    expect(evaluateGate("sca", [f], PROFILES.strict, expired, today).status).toBe("blocked");
    expect(isExcepted(f, valid, today)).toBe(true);
    expect(isExcepted(f, expired, today)).toBe(false);
  });

  it("verified secrets block regardless of severity lists", () => {
    const gate = evaluateGate(
      "secrets",
      [{ id: "SEC-1", stage: "secrets", severity: "critical", title: "t", detail: "d", verified: true }],
      PROFILES.relaxed,
      [],
      today,
    );
    expect(gate.status).toBe("blocked");
  });
});

describe("storage: memory adapter round-trip with teardown", () => {
  it("save/list/clear with deterministic teardown", async () => {
    const adapter = new MemoryAdapter();
    const run = executeRun({ scenario: "audit-week", seed: 1, policyProfile: "standard" });
    await adapter.saveRun(run);
    await adapter.saveRun(executeRun({ scenario: "first-pipeline", seed: 2, policyProfile: "standard" }));
    const list = await adapter.listRuns();
    expect(list.length).toBe(2);
    expect(list[0]?.scenario).toBe("first-pipeline");
    await adapter.clear();
    expect((await adapter.listRuns()).length).toBe(0);
  });
});
