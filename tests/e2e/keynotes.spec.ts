import { expect, test } from "@playwright/test";

test("an admin adds a keynote speaker and the public page shows the time in Eastern and IST", async ({ page }) => {
  await page.goto("/keynotes");
  await expect(page.getByText("Opening April 2027.")).toBeVisible();

  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("admin@example.test");
  await page.getByLabel("Password").fill("test-password-123");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();

  await page.getByRole("link", { name: "Keynotes" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Keynotes" })).toBeVisible();
  const form = page.locator('section[aria-labelledby="add-speaker"]');
  await form.getByLabel("Speaker name").fill("Grace Hopper");
  await form.getByLabel("Affiliation").fill("US Navy");
  await form.getByLabel("Talk title").fill("Bugs in the machine");
  await form.getByLabel("Talk starts (US Eastern time)").fill("2027-07-14T10:00");
  await form.getByLabel("Talk ends (US Eastern time)").fill("2027-07-14T11:00");
  await form.getByRole("button", { name: "Add speaker" }).click();
  await expect(page.getByText("Speaker added")).toBeVisible();
  await expect(page.getByRole("cell", { name: "Grace Hopper", exact: true })).toBeVisible();

  await page.goto("/keynotes");
  const card = page.getByRole("listitem").filter({ hasText: "Grace Hopper" });
  await expect(card.getByRole("heading", { name: "Grace Hopper" })).toBeVisible();
  await expect(card).toContainText("Bugs in the machine");
  await expect(card).toContainText("Wed, Jul 14, 2027 · 10:00 AM – 11:00 AM ET");
  await expect(card).toContainText("Wed, Jul 14, 2027 · 7:30 PM – 8:30 PM IST");

  await page.goto("/");
  await expect(page.getByText("1 keynote speaker announced")).toBeVisible();
});
