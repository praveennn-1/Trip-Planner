import { expect, test } from "@playwright/test";

const SCREENSHOT_DIR =
  "/Users/praveen/.gemini/antigravity/brain/1d5a6d30-b952-40ad-8c2c-63496577e2dd/scratch";

test.describe("BharatYatra End-to-End Verification", () => {
  test("Home renders video-theme navy hero, India Map, Street/Satellite toggle, i18n, and dark mode", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/en", { waitUntil: "networkidle" });

    const map = page.getByTestId("maplibre-container").first();
    await expect(map).toBeVisible();
    await expect(map).toHaveAttribute("data-map-mode", "street");

    await page.waitForTimeout(1800);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/home-desktop.png`, fullPage: false });

    // Switch India Map to Satellite view
    const toggle = page.getByTestId("map-layer-toggle").first();
    await toggle.getByRole("button", { name: /Satellite/i }).click();
    await expect(map).toHaveAttribute("data-map-mode", "satellite");
    await page.waitForTimeout(2500);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/home-satellite.png`, fullPage: false });

    // Switch back to Street view
    await toggle.getByRole("button", { name: /Street/i }).click();
    await expect(map).toHaveAttribute("data-map-mode", "street");

    // i18n switching en -> ta -> hi -> en (as-needed localePrefix maps English to "/")
    await page.getByRole("button", { name: "Switch language to ta" }).click();
    await expect(page).toHaveURL(/\/ta/);
    await page.getByRole("button", { name: "Switch language to hi" }).click();
    await expect(page).toHaveURL(/\/hi/);
    await page.getByRole("button", { name: "Switch language to en" }).click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // Dark mode toggle
    await page.getByRole("button", { name: "Switch to dark mode" }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: "Switch to light mode" }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
  });

  test("Responsive layouts across 360px, 768px, and 1280px with mobile bottom nav", async ({
    page,
  }) => {
    for (const vp of [
      { width: 360, height: 800 },
      { width: 768, height: 800 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto("/", { waitUntil: "networkidle" });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 2,
      );
      expect(overflow).toBe(false);
      if (vp.width === 360) {
        await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
        await page.waitForTimeout(1200);
        await page.screenshot({ path: `${SCREENSHOT_DIR}/home-mobile.png`, fullPage: false });
      }
    }
  });

  test("DB-grounded planner generates split itinerary + map + diff-confirmed AI edit", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/en/planner", { waitUntil: "networkidle" });

    await page.getByRole("button", { name: /Generate Grounded Itinerary/i }).click();
    await expect(page.getByRole("tab", { name: "Itinerary & Map" })).toBeVisible({ timeout: 20000 });
    await expect(page.getByTestId("maplibre-container").first()).toBeVisible();

    // Satellite toggle inside Split Itinerary Map
    const toggle = page.getByTestId("map-layer-toggle").first();
    await toggle.getByRole("button", { name: /Satellite/i }).click();
    await expect(page.getByTestId("maplibre-container").first()).toHaveAttribute(
      "data-map-mode",
      "satellite",
    );

    // AI chat diff confirmation flow
    await page.getByLabel("AI chat edit instruction").fill("Make day 2 cheaper");
    await page.getByRole("button", { name: "Preview Diff" }).click();
    await expect(page.getByText(/Proposed Diff:/i)).toBeVisible({ timeout: 15000 });
    await page.getByRole("button", { name: "Confirm & Apply" }).click();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/planner-split.png`, fullPage: false });
  });

  test("From-My-City, Curated Trips, Traveler Account & Admin RBAC Guard", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto("/en/from-my-city", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading").first()).toBeVisible();

    await page.goto("/en/trips", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading").first()).toBeVisible();

    // Ensure login page has no hardcoded demo buttons
    await page.goto("/login", { waitUntil: "networkidle" });
    await expect(page.getByRole("button", { name: /Fill demo/i })).toHaveCount(0);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/login-desktop.png`, fullPage: false });

    // Register a real user and verify /account + /admin RBAC guard
    const uniqueEmail = `e2e-${Date.now()}@bharatyatra.in`;
    await page.goto("/register", { waitUntil: "networkidle" });
    await page.getByPlaceholder("Full name").fill("E2E Traveler");
    await page.getByPlaceholder("Email address").fill(uniqueEmail);
    await page.getByPlaceholder("Password (min 8 characters)").fill("StrongPass123!");
    await page.getByRole("button", { name: /Create Account/i }).click();
    await expect(page).toHaveURL(/\/account$/, { timeout: 15000 });
    await expect(page.getByRole("heading", { name: /Saved Trips/i })).toBeVisible();

    await page.goto("/admin", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: /Admin & Editor Access Required/i })).toBeVisible();
  });
});
