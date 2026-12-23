import { beforeEach, describe, expect, it, vi } from "vitest";
import { seed } from "@/db/seed";
import { resetRateLimits } from "@/lib/rate-limit";
import { FakePayPal } from "./fake-paypal";
import { insertPaper } from "./fixtures";
import { resetDb } from "./helpers";

const { fake } = vi.hoisted(() => ({ fake: { current: null as unknown } }));
vi.mock("@/lib/paypal", async (orig) => ({ ...(await orig<object>()), paypalClient: () => fake.current }));
vi.mock("@/lib/auth-guard", () => ({ requireRole: vi.fn(), AuthGuardError: class extends Error {} }));
vi.mock("@/lib/email", () => ({ sendMail: vi.fn() }));
vi.mock("next/cache", () => ({ updateTag: vi.fn(), revalidatePath: vi.fn(), cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("next/server", () => ({ connection: async () => {} }));

import { POST as captureOrder } from "@/app/api/paypal/capture-order/route";
import { POST as createOrder } from "@/app/api/paypal/create-order/route";
import { POST as webhook } from "@/app/api/paypal/webhook/route";

const valid = {
  fullName: "Grace Hopper", email: "grace@example.test", affiliation: "Navy", country: "USA",
  category: "academic", mode: "virtual", papers: [{ paperId: "P1", extraPages: 0 }], needsVisa: false, consent: true,
};

const post = (body: unknown, ip = "203.0.113.5", headers: Record<string, string> = {}) =>
  new Request("http://localhost/api/paypal/create-order", {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

beforeEach(async () => {
  await resetDb();
  await seed();
  await insertPaper("P1");
  resetRateLimits();
  fake.current = new FakePayPal();
  // Registration opens in April 2027; the routes use the real clock.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2027-05-01T12:00:00Z") });
});

describe("PayPal routes", () => {
  it("returns field errors for an empty body", async () => {
    const res = await createOrder(post({}));
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.errors.fullName).toEqual(["Enter your full name"]);
  });

  it("returns 400 for a body that is not JSON", async () => {
    expect((await createOrder(post("not json"))).status).toBe(400);
  });

  it("creates an order and captures it", async () => {
    const res = await createOrder(post(valid));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toMatchObject({ orderId: "ORDER-1", regNo: "CP27-0001" });
    expect(body.token).toEqual(expect.any(String));
    const cap = await captureOrder(
      new Request("http://localhost/api/paypal/capture-order", { method: "POST", body: JSON.stringify({ orderId: body.orderId }) }),
    );
    expect(cap.status).toBe(200);
    expect(await cap.json()).toEqual({ regNo: "CP27-0001" });
  });

  it("silently refuses a filled honeypot", async () => {
    const res = await createOrder(post({ ...valid, company_website: "spam" }));
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ message: "Registration could not be submitted." });
  });

  it("rate-limits after 10 attempts from one address", async () => {
    for (let i = 0; i < 10; i++) await createOrder(post({}));
    const res = await createOrder(post({}));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ message: "Too many attempts. Please try again in a few minutes." });
    expect((await createOrder(post({}, "198.51.100.7"))).status).toBe(400);
  });

  it("rejects a webhook that fails verification", async () => {
    (fake.current as FakePayPal).next.verify = false;
    const res = await webhook(new Request("http://localhost/api/paypal/webhook", { method: "POST", body: "{}" }));
    expect(res.status).toBe(400);
  });

  it("accepts a verified webhook", async () => {
    const body = JSON.stringify({ id: "WH-1", event_type: "CHECKOUT.ORDER.APPROVED", resource: {} });
    const res = await webhook(new Request("http://localhost/api/paypal/webhook", { method: "POST", body }));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });
});
