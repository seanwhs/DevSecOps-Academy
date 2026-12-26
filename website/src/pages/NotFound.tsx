// 404 — rendered for unknown routes; also mirrors dist/404.html for GH Pages.
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
      <div className="text-6xl font-extrabold text-[var(--primary)]">404</div>
      <p className="max-w-md text-[var(--dim)]">
        That route is not part of the pipeline. If you arrived from an old link after a sub-path deploy,
        the <code className="text-[var(--primary)]">404.html</code> fallback should have redirected you here — it worked.
      </p>
      <Link to="/" className="rounded-lg bg-[var(--primary)] px-5 py-2.5 font-semibold text-[#06222c] hover:brightness-110">
        Back to the pipeline
      </Link>
    </div>
  );
}
