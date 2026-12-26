/**
 * Flaky test suite specimens (Lab 3). These are deliberately flaky patterns;
 * the lab's job is to classify and fix them by class.
 * Kept out of the default test run via the .flaky suffix (vitest exclude).
 */

// CLASS 1 — shared database state
export function classSharedState(): string {
  // rows leak between tests because the table is never reset
  return "db.queue.push(job); return db.queue.length;"; // factory reset + transaction rollback fixes
}

// CLASS 2 — time dependence
export function classTimeDependence(now: Date): string {
  // fails when the day boundary is crossed between assertion and execution
  const key = `runs-${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  return key; // fix: inject a fixed clock in tests
}

// CLASS 3 — port/resource collision
export function classPortCollision(): number {
  // hard-coded port collides under parallel workers
  return 3000; // fix: ephemeral ports (listen(0))
}

// CLASS 4 — order dependence
let warmed = false;
export function classOrderDependence(): boolean {
  // passes only if the warm-up test ran first — a real setup bug
  if (!warmed) throw new Error("cache not warmed");
  return true;
}
export function warmUp(): void {
  warmed = true;
}
