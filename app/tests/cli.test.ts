/**
 * CLI tests: parser contract, exit codes, report formatting, stable JSON.
 */
import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { formatReport, main, parseArgs, stableJson } from "../src/cli/cli.js";
import { executeRun } from "../src/engine/scenarios.js";

describe("parseArgs", () => {
  it("parses flags with values", () => {
    const args = parseArgs(["--scenario", "supply-chain", "--seed", "42", "--policy", "strict", "--json"]);
    expect(args.scenario).toBe("supply-chain");
    expect(args.seed).toBe("42");
    expect(args.policy).toBe("strict");
    expect(args.json).toBe(true);
  });
});

describe("main() dispatch contract", () => {
  it("scenarios lists all eight and exits 0", () => {
    const logs: string[] = [];
    const orig = console.log;
    console.log = (...a: unknown[]) => logs.push(a.join(" "));
    const code = main(["scenarios"]);
    console.log = orig;
    expect(code).toBe(0);
    expect(logs.join("\n")).toContain("first-pipeline");
    expect(logs.join("\n")).toContain("audit-week");
  });

  it("run exits 0 when pipeline passes, 1 when blocked", () => {
    const orig = console.log;
    console.log = () => {};
    const passed = main(["run", "--scenario", "first-pipeline", "--seed", "42", "--policy", "standard"]);
    const blocked = main(["run", "--scenario", "supply-chain", "--seed", "42", "--policy", "strict"]);
    console.log = orig;
    expect(passed).toBe(0);
    expect(blocked).toBe(1);
  });

  it("unknown scenario exits 2 with a helpful message", () => {
    const errs: string[] = [];
    const orig = console.error;
    console.error = (...a: unknown[]) => errs.push(a.join(" "));
    const code = main(["run", "--scenario", "nope"]);
    console.error = orig;
    expect(code).toBe(2);
    expect(errs.join(" ")).toMatch(/Unknown scenario/);
  });

  it("--out writes stable JSON (exit code matches verdict)", () => {
    const orig = console.log;
    console.log = () => {};
    const code = main(["run", "--scenario", "first-pipeline", "--seed", "42", "--policy", "standard", "--json", "--out", "/tmp/pf-test-run.json"]);
    const blockedCode = main(["run", "--scenario", "supply-chain", "--seed", "42", "--policy", "standard", "--json", "--out", "/tmp/pf-test-run-blocked.json"]);
    console.log = orig;
    expect(code).toBe(0);
    expect(blockedCode).toBe(1);
    const content = fs.readFileSync("/tmp/pf-test-run.json", "utf-8");
    expect(content).toContain('"scenario": "first-pipeline"');
    expect(content).toContain('"verdict": "passed"');
    fs.rmSync("/tmp/pf-test-run.json", { force: true });
    fs.rmSync("/tmp/pf-test-run-blocked.json", { force: true });
  });
});

describe("report formatting", () => {
  it("human report names stages, verdict, and blocking finding", () => {
    const run = executeRun({ scenario: "supply-chain", seed: 42, policyProfile: "strict" });
    const text = formatReport(run);
    expect(text).toContain("Verdict: BLOCKED");
    expect(text).toContain("✗");
    expect(text).toContain(run.summary.blockingFindingId ?? "");
  });

  it("stable JSON keeps fixed key order for hashing", () => {
    const run = executeRun({ scenario: "first-pipeline", seed: 1, policyProfile: "relaxed" });
    const json = stableJson(run);
    expect(json.indexOf('"scenario"')).toBeLessThan(json.indexOf('"seed"'));
    expect(json.indexOf('"seed"')).toBeLessThan(json.indexOf('"verdict"'));
  });
});
