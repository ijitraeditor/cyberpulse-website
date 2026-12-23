import { beforeEach, describe, expect, it } from "vitest";
import {
  centsToPaypal,
  paypalApiBase,
  paypalClient,
  paypalToCents,
  PayPalError,
  resetPayPalTokenCache,
} from "@/lib/paypal";

const SECRET = "super-secret-value";
const env = {
  PAYPAL_ENV: "sandbox",
  PAYPAL_CLIENT_ID: "client-id",
  PAYPAL_CLIENT_SECRET: SECRET,
  PAYPAL_WEBHOOK_ID: "WH-1",
} as unknown as NodeJS.ProcessEnv;

type Call = { url: string; init: RequestInit };

function fakeFetch(handler: (url: string, init: RequestInit) => { status?: number; body: unknown }) {
  const calls: Call[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (url.endsWith("/v1/oauth2/token")) {
      return new Response(JSON.stringify({ access_token: "TOKEN", expires_in: 3600 }), { status: 200 });
    }
    const { status = 200, body } = handler(url, init);
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { impl, calls };
}

const completed = {
  id: "ORDER1",
  status: "COMPLETED",
  payer: { email_address: "p@x.test" },
  purchase_units: [
    {
      payments: {
        captures: [{ id: "CAP1", status: "COMPLETED", amount: { currency_code: "USD", value: "950.00" }, custom_id: "7" }],
      },
    },
  ],
};

beforeEach(() => resetPayPalTokenCache());

describe("amounts", () => {
  it("converts cents and PayPal strings without floats", () => {
    expect(centsToPaypal(55000)).toBe("550.00");
    expect(centsToPaypal(5)).toBe("0.05");
    expect(paypalToCents("550.00")).toBe(55000);
    expect(paypalToCents("1099")).toBe(109900);
    expect(paypalToCents("0.5")).toBe(50);
    expect(() => paypalToCents("12.345")).toThrow();
    expect(() => paypalToCents("abc")).toThrow();
  });
});

describe("paypalApiBase", () => {
  it("picks live, sandbox or an override", () => {
    expect(paypalApiBase({ PAYPAL_ENV: "live" } as unknown as NodeJS.ProcessEnv)).toBe("https://api-m.paypal.com");
    expect(paypalApiBase({ PAYPAL_ENV: "sandbox" } as unknown as NodeJS.ProcessEnv)).toBe("https://api-m.sandbox.paypal.com");
    expect(paypalApiBase({} as unknown as NodeJS.ProcessEnv)).toBe("https://api-m.sandbox.paypal.com");
    expect(paypalApiBase({ PAYPAL_ENV: "live", PAYPAL_API_BASE: "http://localhost:3401" } as unknown as NodeJS.ProcessEnv)).toBe(
      "http://localhost:3401",
    );
  });
});

describe("paypalClient", () => {
  it("creates orders with one cached token and the server amount", async () => {
    const { impl, calls } = fakeFetch(() => ({ status: 201, body: { id: "ORDER1" } }));
    const client = paypalClient(env, impl);
    const input = { amountCents: 95000, customId: "7", invoiceId: "CP27-0007", description: "CyberPulse 2027 registration CP27-0007" };
    expect(await client.createOrder(input)).toEqual({ id: "ORDER1" });
    await client.createOrder(input);
    expect(calls.filter((c) => c.url.endsWith("/v1/oauth2/token"))).toHaveLength(1);
    const order = calls.find((c) => c.url.endsWith("/v2/checkout/orders"))!;
    const body = JSON.parse(String(order.init.body));
    expect(body.intent).toBe("CAPTURE");
    expect(body.purchase_units[0]).toMatchObject({
      amount: { currency_code: "USD", value: "950.00" },
      custom_id: "7",
      invoice_id: "CP27-0007",
    });
    expect(new Headers(order.init.headers).get("PayPal-Request-Id")).toBe("CP27-0007");
  });

  it("maps a completed capture", async () => {
    const { impl } = fakeFetch(() => ({ status: 201, body: completed }));
    const result = await paypalClient(env, impl).captureOrder("ORDER1");
    expect(result).toEqual({
      status: "COMPLETED",
      captureId: "CAP1",
      amountCents: 95000,
      currency: "USD",
      customId: "7",
      payerEmail: "p@x.test",
    });
  });

  it("reads the order when it was already captured", async () => {
    const { impl, calls } = fakeFetch((url, init) =>
      url.endsWith("/capture")
        ? { status: 422, body: { name: "UNPROCESSABLE_ENTITY", details: [{ issue: "ORDER_ALREADY_CAPTURED" }] } }
        : init.method === "GET"
          ? { body: completed }
          : { status: 500, body: {} },
    );
    const result = await paypalClient(env, impl).captureOrder("ORDER1");
    expect(result.captureId).toBe("CAP1");
    expect(calls.at(-1)?.init.method).toBe("GET");
  });

  it("verifies webhooks only with all headers and a SUCCESS answer", async () => {
    const { impl } = fakeFetch(() => ({ body: { verification_status: "SUCCESS" } }));
    const client = paypalClient(env, impl);
    expect(await client.verifyWebhook(new Headers(), "{}")).toBe(false);
    const headers = new Headers({
      "paypal-auth-algo": "SHA256withRSA",
      "paypal-cert-url": "https://api.paypal.com/cert",
      "paypal-transmission-id": "T1",
      "paypal-transmission-sig": "SIG",
      "paypal-transmission-time": "2027-05-01T00:00:00Z",
    });
    expect(await client.verifyWebhook(headers, '{"id":"WH-EVT"}')).toBe(true);
    const { impl: failing } = fakeFetch(() => ({ body: { verification_status: "FAILURE" } }));
    expect(await paypalClient(env, failing).verifyWebhook(headers, "{}")).toBe(false);
  });

  it("never puts the secret in an error", async () => {
    const { impl } = fakeFetch(() => ({ status: 500, body: { name: "INTERNAL_SERVER_ERROR" } }));
    const err = await paypalClient(env, impl)
      .createOrder({ amountCents: 100, customId: "1", invoiceId: "CP27-0001", description: "x" })
      .catch((e) => e);
    expect(err).toBeInstanceOf(PayPalError);
    expect(err.status).toBe(500);
    expect(String(err.message)).not.toContain(SECRET);
    expect(JSON.stringify(err)).not.toContain(SECRET);
  });
});
