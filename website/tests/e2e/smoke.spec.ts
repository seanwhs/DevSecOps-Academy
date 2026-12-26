// E2E smoke (Playwright): route rendering, 404 fallback, sandbox iframe + controls,
// 3D mount/fallback, and zero console/page errors.
import { expect, test } from "@playwright/test";

test.describe("portal smoke", () => {
  const consoleErrors: string[] = [];

  test.beforeEach(() => {
    consoleErrors.length = 0;
  });

  test("home renders with hero and feature cards", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
    await page.goto("./");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("fast path");
    await expect(page.getByText("The ecosystem")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("library loads and reader opens with rigor toggles", async ({ page }) => {
    await page.goto("./library");
    await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
    await page.getByRole("link", { name: /Main Book/ }).first().click();
    await expect(page.getByRole("heading", { name: /Main Book/ })).toBeVisible();
    await expect(page.getByRole("group", { name: "Rigor depth" })).toBeVisible();
  });

  test("404 fallback renders for unknown route", async ({ page }) => {
    await page.goto("./this/route/does-not-exist");
    await expect(page.getByText("404", { exact: true })).toBeVisible();
  });

  test("live demo embeds the sandbox with controls", async ({ page }) => {
    test.setTimeout(60000);
    await page.goto("./live-demo");
    await expect(page.getByRole("heading", { name: /Live Demo/ })).toBeVisible();
    const iframe = page.locator("iframe[title='PipelineForge embedded application']");
    await expect(iframe).toBeVisible();
    await iframe.waitFor({ state: "attached" });
    const frame = page.frameLocator("iframe[title='PipelineForge embedded application']");
    await expect(frame.getByRole("heading", { name: "DevSecOps pipeline sandbox" })).toBeVisible({ timeout: 30000 });
    // The sandbox script must actually run, not just serve its static HTML.
    await expect(frame.locator("#scenario option")).not.toHaveCount(0);
    await frame.getByRole("button", { name: "Run pipeline" }).click();
    await expect(frame.locator("#stages tbody tr").first()).toBeVisible();
    await page.getByRole("button", { name: "Reset / Sandbox State" }).click();
    await page.getByRole("button", { name: /Full-screen/ }).click();
    await page.getByRole("button", { name: /Exit full screen/ }).click();
  });

  test("game mounts the 3D canvas (or explicit fallback) without crashing", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto("./game");
    await page.getByRole("button", { name: /Start round/ }).click();
    const canvas = page.locator("canvas");
    const fallback = page.getByText(/3D is unavailable/);
    await expect(canvas.or(fallback)).toBeVisible({ timeout: 15000 });
    expect(errors.filter((e) => !e.includes("WebGL")).length).toBe(0);
    // A package takes several seconds to reach the gate, so none can be missed yet.
    await page.waitForTimeout(3000);
    await expect(page.getByText(/^Missed/)).toHaveText("Missed 0");
    if (await canvas.isVisible()) await expect(canvas).toBeInViewport({ ratio: 0.99 });
  });

  test("assessments bank validates and scores", async ({ page }) => {
    await page.goto("./assessments");
    await expect(page.getByText(/validated items/)).toBeVisible();
    const firstQuestion = page.locator(".rounded-lg.border").filter({ hasText: /^1\. / }).first();
    await expect(firstQuestion).toBeVisible({ timeout: 15000 });
    await firstQuestion.locator(".grid > button").first().click();
    await page.getByRole("button", { name: "Submit answers" }).click();
    await expect(page.getByText(/Score: /)).toBeVisible();
  });

  test("downloads page exposes all artifacts", async ({ page }) => {
    await page.goto("./downloads");
    await expect(page.getByText("Main Book (PDF)")).toBeVisible();
    await expect(page.getByText("Slide Deck (PPTX)")).toBeVisible();
    await expect(page.getByText("Student Guide (PDF)")).toBeVisible();
  });
});
