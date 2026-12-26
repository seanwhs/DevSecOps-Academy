# Part 4 — Scanner Simulations: SAST, SCA, Secrets, Images

**Status: Completed | Active: this part | Next: [Part 5 — The Command-Line Interface](part-05-command-line.md)**

## The Target

Four scanner simulations that emit typed findings — SAST (Semgrep-style), SCA (advisory database), secrets (verified vs. expired), and image scan (OS-package CVEs) — plus the SBOM generator and the reachability enricher.

## The Concept

Each simulation is a *model of the discipline*, not a fake: findings carry severity, reachability, rule ids, and fix hints, exactly the fields vulnerability management (Chapter 5) needs to route work. The SCA simulation maintains a small in-repo advisory fixture (`fixtures/advisories.json`) modeled on the GHSA format — ids, affected ranges, fixed versions, CVSS scores — so dependency resolution and upgrade advice behave like the real thing.

## The Implementation

The SCA stage resolves the scenario's dependency graph, matches ranges against advisories, and produces fix suggestions:

```typescript
// src/engine/scanners/sca.ts (essentials)
export function scanSca(ctx: RunContext, graph: DependencyGraph): Finding[] {
  const findings: Finding[] = [];
  for (const pkg of graph.packages) {
    for (const adv of ADVISORIES.filter(a => a.package === pkg.name && inRange(pkg.version, a.vulnerable))) {
      findings.push({
        id: `SCA-${adv.id}-${pkg.name}`, stage: "sca",
        severity: severityFromCvss(adv.cvss),
        title: `${adv.summary} in ${pkg.name}@${pkg.version}`,
        detail: `Advisory ${adv.id}. Fix: upgrade to ${adv.fixed}.`,
        reachable: reachable(pkg, adv.function, ctx.state.calls),
        rule: adv.id,
      });
    }
  }
  return findings;
}
```

The secrets simulation distinguishes **verified** findings (the credential format matches and a liveness check would succeed — modeled as a fixture flag) from expired ones, because Chapter 4 makes exactly that distinction the emergency criterion. The SAST simulation pattern-matches the fixture source snippets (string-built SQL, `Math.random()` tokens, host-header interpolation) with rule ids that mirror real Semgrep convention. The SBOM generator emits CycloneDX-shaped JSON into the run artifacts — the workbook's Lab 5 standing query runs against this artifact.

## The Verification

- `npm test -- scanners` covers: advisory range matching at boundaries (the fixed version does *not* match), reachability flipping severity routing, verified-secret emergency classification, and SBOM determinism (same seed → byte-identical SBOM artifact).
- `node dist-cli/cli.js explain gate:sca --scenario supply-chain --seed 42` prints the gate's decision trace: each finding, its severity, reachability, and whether an exception applied — the auditability property from Chapter 9.

## Common Mistakes

Modeling severity as a number scale — severities route differently (criticals block, mediums ticket); keep the enum. Forgetting reachability on SCA findings — the policy layer then can't implement the book's threshold rule and every high blocks regardless, recreating the noise problem the book spends a chapter fixing.
