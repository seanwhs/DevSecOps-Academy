/**
 * Dependency graph + advisory database for the SCA simulation (tutorials/part-04).
 * Advisory fixtures are modeled on the GHSA format. Sample data.
 */
import type { Finding, Severity } from "../types.js";

export interface Package {
  name: string;
  version: string;
  direct: boolean;
}

export interface DependencyGraph {
  packages: Package[];
  /** functions the application actually calls, per package (reachability) */
  calls: Record<string, string[]>;
}

export interface Advisory {
  id: string;
  package: string;
  vulnerable: string;      // semver-style "<x.y.z" upper bound (fixtures use simple ranges)
  fixed: string;
  cvss: number;
  summary: string;
  fn: string;              // vulnerable function, used for reachability
}

export const ADVISORIES: Advisory[] = [
  { id: "GHSA-35jh-r3h4-6jhm", package: "lodash", vulnerable: "<4.17.21", fixed: "4.17.21", cvss: 7.4, summary: 'Prototype pollution in "zipObjectDeep"', fn: "zipObjectDeep" },
  { id: "GHSA-pfrx-2q88-qq97", package: "got", vulnerable: "<11.8.5", fixed: "11.8.5", cvss: 7.5, summary: "Redirect flow can leak Authorization headers", fn: "request" },
  { id: "GHSA-3h5v-q93c-6h6q", package: "json5", vulnerable: "<2.2.2", fixed: "2.2.2", cvss: 7.2, summary: "Prototype pollution via parse", fn: "parse" },
  { id: "GHSA-wf5p-g6vw-rhxx", package: "express", vulnerable: "<4.19.2", fixed: "4.19.2", cvss: 6.5, summary: "Open redirect on malformed route", fn: "router" },
  { id: "GHSA-7fh5-64p2-3v2j", package: "qs", vulnerable: "<6.10.4", fixed: "6.10.4", cvss: 7.5, summary: "DoS via extended query parsing", fn: "parse" },
  { id: "GHSA-mq6q-9m4h-x9p1", package: "libx-demo", vulnerable: "<2.0.4", fixed: "2.0.4", cvss: 9.8, summary: "Remote code execution via crafted request bodies", fn: "deserialize" },
];

function versionTuple(v: string): number[] {
  return v.split(".").map((n) => parseInt(n, 10));
}

function below(v: string, bound: string): boolean {
  const a = versionTuple(v);
  const b = versionTuple(bound);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const ai = a[i] ?? 0;
    const bi = b[i] ?? 0;
    if (ai !== bi) return ai < bi;
  }
  return false;
}

export function inRange(version: string, range: string): boolean {
  if (range.startsWith("<")) return below(version, range.slice(1));
  return version === range;
}

export function severityFromCvss(cvss: number): Severity {
  if (cvss >= 9.0) return "critical";
  if (cvss >= 7.0) return "high";
  if (cvss >= 4.0) return "medium";
  if (cvss > 0) return "low";
  return "info";
}

/** Reachability: is the vulnerable function actually in the app's call set? */
export function reachable(graph: DependencyGraph, pkg: string, fn: string): boolean {
  return (graph.calls[pkg] ?? []).includes(fn);
}

export function scanSca(graph: DependencyGraph): Finding[] {
  const findings: Finding[] = [];
  for (const pkg of graph.packages) {
    for (const adv of ADVISORIES) {
      if (adv.package !== pkg.name || !inRange(pkg.version, adv.vulnerable)) continue;
      const isReachable = reachable(graph, pkg.name, adv.fn);
      findings.push({
        id: `SCA-${adv.id}-${pkg.name}`,
        stage: "sca",
        severity: severityFromCvss(adv.cvss),
        title: `${adv.summary} in ${pkg.name}@${pkg.version}`,
        detail: `Advisory ${adv.id} (CVSS ${adv.cvss}). Fix: upgrade to ${adv.fixed}. ` +
          (isReachable ? "Vulnerable function is called by application code." : "Vulnerable function is not called by application code (unreachable)."),
        reachable: isReachable,
        rule: adv.id,
      });
    }
  }
  return findings;
}
