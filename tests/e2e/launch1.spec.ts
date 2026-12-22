import { expect, test } from "@playwright/test";
import sitemap from "../../src/app/sitemap";

const routes = sitemap().map((entry) => new URL(entry.url).pathname);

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
  await expect(page.getByRole("heading", { name: "Important dates" })).toBeVisible();
  await expect(page.getByText("Next deadline")).toBeVisible();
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
