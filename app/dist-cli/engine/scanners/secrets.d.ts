/**
 * Secrets scanner simulation — verified vs expired credentials (tutorials/part-04).
 * The book's rule: a verified finding is an emergency; rotation (not deletion) is the fix.
 */
import type { Finding, Rng } from "../types.js";
export interface PlantedSecret {
    /** stable id — the file:line-ish locator */
    id: string;
    title: string;
    detail: string;
    /** Format looks like a live provider credential and the fixture says it would verify. */
    verified: boolean;
    /** Present only in git history (already removed from the working tree). */
    historyOnly?: boolean;
    /** Obfuscation (base64/split) — still a finding: reassembly is trivial. */
    obfuscated?: boolean;
}
export declare const PLANTED_SECRETS: PlantedSecret[];
export declare function scanSecrets(rng: Rng): Finding[];
/** History scan: returns only the history-only planted findings. */
export declare function scanHistory(): Finding[];
