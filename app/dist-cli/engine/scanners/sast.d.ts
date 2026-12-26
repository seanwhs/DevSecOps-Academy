/**
 * SAST simulation — rule-based pattern matches over fixture source (tutorials/part-04).
 * Rule ids mirror Semgrep conventions. The planted flaws mirror Lab 6.
 */
import type { Finding, Rng } from "../types.js";
export interface SastRule {
    id: string;
    language: string;
    severity: Finding["severity"];
    title: string;
    detail: string;
    owasp: string;
    /** fixture snippet ids this rule fires on */
    matches: string[];
}
export declare const SAST_RULES: SastRule[];
export interface Snippet {
    id: string;
    source: string;
}
/** Noise snippets — present in most scenarios; tuned-out via rule exclusions (Chapter 5). */
export declare const SNIPPETS: Snippet[];
/** Flaw snippets — Lab 6's planted reset-password flaws (scanner-noise scenario only). */
export declare const FLAW_SNIPPETS: Snippet[];
export declare function scanSast(rng: Rng, opts?: {
    extraSnippets?: string[];
}): Finding[];
