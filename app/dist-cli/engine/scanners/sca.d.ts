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
    vulnerable: string;
    fixed: string;
    cvss: number;
    summary: string;
    fn: string;
}
export declare const ADVISORIES: Advisory[];
export declare function inRange(version: string, range: string): boolean;
export declare function severityFromCvss(cvss: number): Severity;
/** Reachability: is the vulnerable function actually in the app's call set? */
export declare function reachable(graph: DependencyGraph, pkg: string, fn: string): boolean;
export declare function scanSca(graph: DependencyGraph): Finding[];
