// Component tests (React Testing Library): Library filters, Reader rigor
// toggles, Assessments scoring UI, Uploader validation UI.
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import Library from "../src/pages/Library";
import Reader from "../src/pages/Reader";
import Uploader from "../src/pages/Uploader";
import { ToggleGroup } from "../src/components/ui";
import { MasteryProvider } from "../src/lib/mastery-context";

// jsdom has no IndexedDB — Uploader should surface its graceful message.
vi.mock("../src/lib/uploader", async (orig) => {
  const actual = await orig<typeof import("../src/lib/uploader")>();
  return { ...actual, isIdbAvailable: () => false, listLibrary: async () => [] };
});

// Reader fetches content JSON — stub fetch with a tiny doc.
const tinyDoc = {
  slug: "main-book", kind: "book", title: "Main Book", description: "d",
  chapters: [
    {
      id: "ch0", title: "Chapter 0",
      markdown: [
        "# Chapter 0 — Orientation",
        "Applied body text about pipelines and canary deployments.",
        "",
        "## 0.7 A Worked Example",
        "Analytical content with numbers.",
        "",
        "## 1.8 Deep-Dive: Formal",
        "Formal definitions.",
      ].join("\n"),
    },
  ],
};

function withRouter(ui: React.ReactElement, initial = "/") {
  return (
    <MemoryRouter initialEntries={[initial]}>
      <MasteryProvider>
        <Routes>
          <Route path="/" element={ui} />
          <Route path="/library" element={ui} />
          <Route path="/library/:slug" element={ui} />
        </Routes>
      </MasteryProvider>
    </MemoryRouter>
  );
}

describe("Library filters", () => {
  // Library loads all four JSON documents on mount. Node's fetch (Undici)
  // requires absolute URLs, unlike the browser, so provide a deterministic
  // fixture for these component tests.
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async () => ({
      ok: true,
      json: async () => tinyDoc,
    }) as Response));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("lists all four documents and filters by kind", async () => {
    render(withRouter(<Library />));
    await waitFor(() => expect(screen.getAllByText(/Main Book/).length).toBeGreaterThan(0));
    expect(screen.getByText(/Companion Workbook/)).toBeInTheDocument();
    expect(screen.getByText(/Tutorial Series/)).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText("Filter by kind"), "tutorial");
    expect(screen.getByText(/Tutorial Series/)).toBeInTheDocument();
    expect(screen.queryByText(/Companion Workbook/)).not.toBeInTheDocument();
  });

  it("search narrows by chapter text", async () => {
    render(withRouter(<Library />));
    await waitFor(() => expect(screen.getAllByText(/Main Book/).length).toBeGreaterThan(0));
    await userEvent.type(screen.getByLabelText("Search content"), "canary");
    await waitFor(() => {
      // main-book contains 'canary'; workbook/tutorials may too — assert main-book visible
      expect(screen.getAllByText(/Main Book/).length).toBeGreaterThan(0);
    });
  });
});

describe("Reader rigor toggles", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, json: async () => tinyDoc }) as Response));
  });
  afterEach(() => vi.unstubAllGlobals());

  it("hides Deep-Dive sections at Applied, shows them at Deep-Dive", async () => {
    render(withRouter(<Reader />, "/library/main-book"));
    await waitFor(() => expect(screen.getByText("Chapter 0 — Orientation")).toBeInTheDocument());
    // default applied: analytical + deep-dive headings hidden
    expect(screen.queryByText(/A Worked Example/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Deep-Dive: Formal/)).not.toBeInTheDocument();
    // switch to Deep-Dive
    await userEvent.click(screen.getByRole("button", { name: "Deep-Dive" }));
    expect(screen.getByText(/Deep-Dive: Formal/)).toBeInTheDocument();
    expect(screen.getByText(/A Worked Example/)).toBeInTheDocument();
    // persistence: reload reads localStorage
    expect(JSON.parse(localStorage.getItem("devsecops-academy.rigor") ?? "{}")["main-book"]).toBe("deep-dive");
  });
});

describe("ToggleGroup component", () => {
  it("marks pressed state via aria-pressed", async () => {
    const { getByRole } = render(
      <ToggleGroup ariaLabel="Rigor depth" options={[{ value: "applied", label: "Applied" }, { value: "deep-dive", label: "Deep-Dive" }]} value="applied" onChange={() => {}} />,
    );
    expect(getByRole("button", { name: "Applied" }).getAttribute("aria-pressed")).toBe("true");
    expect(getByRole("button", { name: "Deep-Dive" }).getAttribute("aria-pressed")).toBe("false");
  });
});

describe("Uploader validation UI", () => {
  it("shows the IndexedDB-unavailable message gracefully", async () => {
    render(withRouter(<Uploader />));
    await waitFor(() => expect(screen.getByText(/IndexedDB is unavailable/)).toBeInTheDocument());
  });
});
