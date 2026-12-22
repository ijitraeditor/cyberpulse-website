import { expect, test, type Page } from "@playwright/test";
import sitemap from "../../src/app/sitemap";

const routes = sitemap().map((entry) => new URL(entry.url).pathname);

/** As the admin seeded into the test database (see playwright.config.ts). */
async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("admin@example.test");
  await page.getByLabel("Password").fill("test-password-123");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
}

test.describe("public routes", () => {
  for (const route of routes) {
    test(`${route} returns 200 with one h1 and no Messiah hosting claim`, async ({ page }) => {
      const response = await page.goto(route);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("h1")).toBeVisible();
      await expect(page).toHaveTitle(/^.+ · CyberPulse 2027$/);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /.{20,}/);
      expect(await page.locator("body").innerText()).not.toMatch(/hosted by messiah/i);
    });
  }

  test("titles are unique", async ({ page }) => {
    const titles: string[] = [];
    for (const route of routes) {
      await page.goto(route);
      titles.push(await page.title());
    }
    expect(new Set(titles).size).toBe(routes.length);
  });
});

test("home shows Dates TBA and no NaN with a null start date", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/Dates TBA/)).toBeVisible();
  // The list itself, not "Next deadline": every seeded date is past after 2027-05-31.
  const dates = page.getByRole("region", { name: "Important dates" });
  await expect(dates.getByRole("listitem").filter({ hasText: "Paper submission" })).toBeVisible();
  await expect(page.getByText(/NaN/)).toHaveCount(0);
});

test("mobile menu opens and Register stays visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const register = page.locator('header a[href="/registration"]');
  await expect(register).toBeVisible();
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("dialog").getByRole("link", { name: "About" })).toBeVisible();
  await expect(register).toBeVisible();
});

test("/admin redirects to the login page", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
});

test("a date added in the admin appears on the home page", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/dates");
  // A year ahead, so the date is upcoming whenever this runs.
  const day = `${new Date().getFullYear() + 1}-09-01`;
  await page.getByLabel("Label").fill("E2E posters due");
  await page.getByLabel("Date", { exact: true }).fill(day);
  await page.getByRole("button", { name: "Add date" }).click();
  await expect(page.getByRole("cell", { name: "E2E posters due", exact: true })).toBeVisible();

  await page.goto("/");
  await expect(
    page.getByRole("region", { name: "Important dates" }).getByText("E2E posters due"),
  ).toBeVisible();
});

test("an expired session shows a form error and keeps the input", async ({ page, context }) => {
  await signIn(page);
  await page.goto("/admin/dates");
  await page.getByLabel("Label").fill("Typed before expiry");
  await page.getByLabel("Date", { exact: true }).fill("2027-06-01");
  await context.clearCookies();
  await page.getByRole("button", { name: "Add date" }).click();

  await expect(page.getByText("Your session expired. Sign in again in a new tab, then save.")).toBeVisible();
  await expect(page.getByLabel("Label")).toHaveValue("Typed before expiry");
  await expect(page).toHaveURL(/\/admin\/dates$/);
});
