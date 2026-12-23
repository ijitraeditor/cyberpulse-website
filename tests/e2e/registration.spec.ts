import { expect, test, type Page } from "@playwright/test";
import path from "node:path";

// One flow: later steps use what earlier ones created.
test.describe.configure({ mode: "serial" });

async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("admin@example.test");
  await page.getByLabel("Password").fill("test-password-123");
  await page.getByRole("button", { name: /sign in/i }).click();
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
}

let bankRegNo = "";
let paypalRegNo = "";

test("the registration page shows the fee table", async ({ page }) => {
  await page.goto("/registration");
  const table = page.getByRole("table", { name: /Registration fees/ });
  await expect(table).toContainText("$650");
  await expect(table).toContainText("$1,295");
});

test("an admin imports accepted papers from a CMT CSV", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/papers");
  await page.getByLabel("CSV file from CMT").setInputFiles(path.resolve("tests/e2e/fixtures/cmt-papers.csv"));
  await page.getByRole("button", { name: "Import papers" }).click();
  await expect(page.getByText("Imported 2 new, updated 0.")).toBeVisible();
  await expect(page.getByRole("cell", { name: "Zero trust, at the edge" })).toBeVisible();
});

test("a visitor registers by bank transfer with a paper and extra pages", async ({ page }) => {
  await page.goto("/registration");
  await page.getByLabel("Full name").fill("Ada Lovelace");
  await page.getByLabel("Email").fill("ada@example.test");
  await page.getByLabel("Affiliation / organization").fill("Analytical Engines");
  await page.getByLabel("Country").fill("United Kingdom");
  await page.getByLabel("Academician, non-member").check();
  await page.getByLabel("Virtual").check();
  await page.getByRole("button", { name: "Add a paper" }).click();
  await page.getByLabel("Paper ID 1").fill("P101");
  await page.getByLabel("Paper ID 1").blur();
  await expect(page.getByText("Zero trust, at the edge")).toBeVisible();
  await page.getByLabel("Extra pages 1").selectOption("2");
  // Early Bird $750 − $200 virtual + 2 × $100 pages.
  await expect(page.getByRole("status", { name: "Price summary" })).toContainText("$750");
  await page.getByLabel(/I accept the/).check();
  await page.getByRole("button", { name: /Register and pay by bank transfer/ }).click();
  await expect(page.getByRole("heading", { name: "Registration saved, payment pending" })).toBeVisible();
  bankRegNo = new URL(page.url()).searchParams.get("reg")!;
  expect(bankRegNo).toMatch(/^CP27-\d{4}$/);
});

test("the admin marks the bank transfer paid and the paper shows as covered", async ({ page }) => {
  await signIn(page);
  await page.goto(`/admin/registrations?q=${bankRegNo}`);
  await page.getByRole("link", { name: bankRegNo }).click();
  await page.getByRole("button", { name: "Mark paid (offline)" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Mark paid (offline)" }).click();
  await expect(page.getByText(`${bankRegNo} marked paid`)).toBeVisible();
  await expect(page.getByRole("region", { name: "Payment" }).getByText("Paid offline", { exact: true })).toBeVisible();
  await page.goto("/admin/papers");
  await expect(page.getByRole("row", { name: /P101/ })).toContainText(bankRegNo);
});

test("PayPal: create, capture and the confirmation page", async ({ page, request }) => {
  const created = await request.post("/api/paypal/create-order", {
    data: {
      fullName: "Alan Turing",
      email: "alan@example.test",
      affiliation: "Bletchley Park",
      country: "United Kingdom",
      category: "industry",
      mode: "in_person",
      papers: [{ paperId: "P102", extraPages: 0 }],
      consent: true,
    },
  });
  expect(created.status()).toBe(200);
  const { orderId, regNo, token } = await created.json();
  expect(orderId).toMatch(/^ORDER-/);

  const captured = await request.post("/api/paypal/capture-order", { data: { orderId } });
  expect(captured.status()).toBe(200);
  expect((await captured.json()).regNo).toBe(regNo);
  paypalRegNo = regNo;

  await page.goto(`/registration/confirmation?reg=${regNo}&t=${token}`);
  await expect(page.getByRole("heading", { name: "You're registered" })).toBeVisible();
  await expect(page.getByText("Total paid").locator("xpath=following-sibling::dd[1]")).toHaveText("$1,195");

  // A wrong token streams the not-found page (200, see ledger) and shows nothing of the registration.
  await page.goto(`/registration/confirmation?reg=${regNo}&t=wrong`);
  await expect(page.getByText("Alan Turing")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "You're registered" })).toHaveCount(0);
});

test("the admin exports registrations as CSV", async ({ page }) => {
  await signIn(page);
  await page.goto("/admin/registrations");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Export CSV" }).click();
  const file = await (await download).path();
  const text = (await import("node:fs")).readFileSync(file, "utf8");
  expect(text).toContain(bankRegNo);
  expect(text).toContain(paypalRegNo);
});
