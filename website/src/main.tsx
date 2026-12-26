// App shell: router v7, layout with nav + mastery context.
import { StrictMode, Suspense, lazy, useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, NavLink, Link } from "react-router-dom";
import "./index.css";
import { MasteryProvider } from "./lib/mastery-context";

// ── Layout ───────────────────────────────────────────────────────────
const NAV = [
  { to: "/", label: "Home" },
  { to: "/library", label: "Library" },
  { to: "/live-demo", label: "Live Demo" },
  { to: "/game", label: "3D Game" },
  { to: "/assessments", label: "Assessments" },
  { to: "/library", label: "", hidden: true },
  { to: "/uploader", label: "Uploader" },
  { to: "/downloads", label: "Downloads" },
  { to: "/about", label: "About" },
];

function Layout({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="theme-root min-h-screen flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-[var(--primary)] focus:text-black focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[rgba(11,28,44,0.92)] backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/" className="flex items-center gap-2 font-bold">
            <span className="rounded-md bg-[var(--primary)] px-2 py-0.5 text-[#06222c]">DS</span>
            <span className="hidden sm:inline">DevSecOps Academy</span>
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
            {NAV.filter((n) => !n.hidden).map((n) => (
              <NavLink
                key={n.to + n.label}
                to={n.to}
                end={n.to === "/"}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-1.5 text-sm font-semibold ${isActive ? "bg-[var(--surface-2)] text-[var(--primary)]" : "text-[var(--dim)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]"}`
                }
              >
                {n.label}
              </NavLink>
            ))}
          </nav>
          <button
            className="rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm md:hidden"
            aria-expanded={open}
            aria-label="Toggle navigation"
            onClick={() => setOpen(!open)}
          >
            ☰
          </button>
        </div>
        {open && (
          <nav aria-label="Mobile" className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2 md:hidden">
            {NAV.filter((n) => !n.hidden).map((n) => (
              <Link
                key={n.to + n.label}
                to={n.to}
                onClick={() => setOpen(false)}
                className="block rounded-lg px-3 py-2 text-sm text-[var(--text)] hover:bg-[var(--surface-2)]"
              >
                {n.label}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-[var(--border)] px-4 py-6 text-center text-xs text-[var(--dim)]">
        DevSecOps Academy · Draft Edition · MIT (code) · CC BY-SA 4.0 (text & figures) ·{" "}
        <Link to="/about" className="text-[var(--primary)] hover:underline">About the author</Link>
      </footer>
    </div>
  );
}

// Lazy 3D routes: the portal must never block on WebGL bundle load.
const Home = lazy(() => import("./pages/Home"));
const Library = lazy(() => import("./pages/Library"));
const Reader = lazy(() => import("./pages/Reader"));
const LiveDemo = lazy(() => import("./pages/LiveDemo"));
const Game = lazy(() => import("./pages/Game"));
const Assessments = lazy(() => import("./pages/Assessments"));
const Uploader = lazy(() => import("./pages/Uploader"));
const Downloads = lazy(() => import("./pages/Downloads"));
const About = lazy(() => import("./pages/About"));
const NotFound = lazy(() => import("./pages/NotFound"));

function Fallback() {
  return (
    <div className="flex min-h-[40vh] items-center justify-center text-[var(--dim)]" role="status">
      Loading…
    </div>
  );
}

function App() {
  // WebGL support probe with explicit timeout — never an infinite spinner.
  const [webgl, setWebgl] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      const canvas = document.createElement("canvas");
      const ok = Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
      setWebgl(ok);
    } catch {
      setWebgl(false);
    }
    const t = window.setTimeout(() => setWebgl(false), 6000);
    return () => window.clearTimeout(t);
  }, []);
  window.__webglSupported = webgl;

  return (
    <MasteryProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Layout>
          <Suspense fallback={<Fallback />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/library" element={<Library />} />
              <Route path="/library/:slug" element={<Reader />} />
              <Route path="/live-demo" element={<LiveDemo />} />
              <Route path="/game" element={<Game />} />
              <Route path="/assessments" element={<Assessments />} />
              <Route path="/uploader" element={<Uploader />} />
              <Route path="/downloads" element={<Downloads />} />
              <Route path="/about" element={<About />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
    </MasteryProvider>
  );
}

createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

declare global {
  interface Window {
    __webglSupported: boolean | null;
  }
}
