import path from "node:path";
import { expect, test } from "@playwright/test";
import sitemap from "../../src/app/sitemap";

const routes = sitemap().map((entry) => new URL(entry.url).pathname);

for (const width of [320, 1440]) {
  test.describe(`at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });
    for (const route of routes) {
      test(`${route}: one h1, no sideways scroll, alt on every image`, async ({ page }) => {
        await page.goto(route);
        // Wait for streamed sections (e.g. the fee table) so their width is measured too.
        await page.waitForLoadState("networkidle");
        await expect(page.locator("h1")).toHaveCount(1);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow).toBeLessThanOrEqual(0);
        const missingAlt = await page.locator("img:not([alt])").count();
        expect(missingAlt).toBe(0);
        expect(await page.locator("body").innerText()).not.toMatch(/hosted by messiah/i);
      });
    }
  });
}

test("home shows the pillars and the six Explore links", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Four pillars, one conference" })).toBeVisible();
  const explore = page.locator('section[aria-labelledby="explore-title"]');
  await expect(explore.getByRole("link")).toHaveCount(6);
  const hrefs = await explore.getByRole("link").evaluateAll((links) => links.map((l) => l.getAttribute("href")));
  expect(hrefs).toEqual(["/call-for-papers", "/committees", "/keynotes", "/venue", "/program", "/registration"]);
});

test("an uploaded venue photo replaces the placeholder", async ({ page }) => {
  await page.goto("/venue");
  await expect(page.getByText("Placeholder photo")).toBeVisible();

  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("admin@example.test");
  await page.getByLabel("Password").fill("test-password-123");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.goto("/admin/photos");
  const venue = page.locator('section[aria-labelledby="photo-venue"]');
  await venue.getByLabel("Image", { exact: true }).setInputFiles(path.join(process.cwd(), "tests/e2e/fixtures/hall.png"));
  await venue.getByLabel(/Alt text/).fill("Test hall");
  await venue.getByRole("button", { name: "Save venue page banner" }).click();
  await expect(page.getByText("Venue page banner saved")).toBeVisible();

  await page.goto("/venue");
  await expect(page.locator('img[alt="Test hall"]')).toHaveCount(1);
  await expect(page.getByText("Placeholder photo")).toHaveCount(0);
});
