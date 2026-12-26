/**
 * PipelineForge — a deterministic DevSecOps pipeline simulator.
 * License: MIT (DevSecOps Academy ecosystem).
 *
 * Engine types: stages, findings, artifacts, policies, runs.
 * Pure logic only — no platform I/O. See tutorials/part-01.
 */
export function mulberry32(seed) {
    let a = seed >>> 0;
    const next = () => {
        a = (a + 0x6d2b79f5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const gauss = (mean, sd) => {
        const u1 = 1 - next();
        const u2 = next();
        return mean + sd * Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    };
    return {
        next,
        chance: (p) => next() < p,
        pick: (items) => items[Math.floor(next() * items.length) % items.length],
        gauss,
    };
}
// ── Deterministic digest (FNV-1a) — tutorials/part-01 ────────────────
export function fnv1a(input) {
    let h = 0x811c9dc5;
    for (let i = 0; i < input.length; i++) {
        h ^= input.charCodeAt(i);
        h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(16).padStart(8, "0");
}
