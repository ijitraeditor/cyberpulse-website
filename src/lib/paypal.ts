/**
 * PayPal REST (Orders v2 + webhook verification), called only from server code.
 * The secret is read from the environment and never logged, thrown or returned.
 */

export type CaptureResult = {
  status: string;
  captureId: string | null;
  amountCents: number | null;
  currency: string | null;
  customId: string | null;
  payerEmail: string | null;
};

export type PayPalClient = {
  createOrder(i: { amountCents: number; customId: string; invoiceId: string; description: string }): Promise<{ id: string }>;
  captureOrder(orderId: string): Promise<CaptureResult>;
  verifyWebhook(headers: Pick<Headers, "get">, rawBody: string): Promise<boolean>;
};

export class PayPalError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly issue?: string,
  ) {
    super(message);
    this.name = "PayPalError";
  }
}

export function paypalApiBase(env: NodeJS.ProcessEnv = process.env): string {
  if (env.PAYPAL_API_BASE) return env.PAYPAL_API_BASE.replace(/\/$/, "");
  return env.PAYPAL_ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
}

/** 55000 → "550.00". */
export function centsToPaypal(cents: number): string {
  if (!Number.isSafeInteger(cents) || cents < 0) throw new Error("Amount must be whole cents");
  return `${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

/** "550.00" → 55000; string arithmetic, so no float rounding. */
export function paypalToCents(value: string): number {
  const m = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!m) throw new Error(`Not a USD amount: ${value}`);
  return Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
}

const tokenCache = new Map<string, { token: string; expiresAt: number }>();

/** For tests. */
export function resetPayPalTokenCache(): void {
  tokenCache.clear();
}

type Json = Record<string, unknown>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function readCapture(order: any): CaptureResult {
  const capture = order?.purchase_units?.[0]?.payments?.captures?.[0];
  const amount = capture?.amount;
  return {
    status: String(capture?.status ?? order?.status ?? "UNKNOWN"),
    captureId: capture?.id ?? null,
    amountCents: typeof amount?.value === "string" ? paypalToCents(amount.value) : null,
    currency: amount?.currency_code ?? null,
    customId: capture?.custom_id ?? order?.purchase_units?.[0]?.custom_id ?? null,
    payerEmail: order?.payer?.email_address ?? null,
  };
}

const WEBHOOK_HEADERS = [
  ["auth_algo", "paypal-auth-algo"],
  ["cert_url", "paypal-cert-url"],
  ["transmission_id", "paypal-transmission-id"],
  ["transmission_sig", "paypal-transmission-sig"],
  ["transmission_time", "paypal-transmission-time"],
] as const;

export function paypalClient(env: NodeJS.ProcessEnv = process.env, fetchImpl: typeof fetch = fetch): PayPalClient {
  const base = paypalApiBase(env);
  const clientId = env.PAYPAL_CLIENT_ID ?? "";
  const secret = env.PAYPAL_CLIENT_SECRET ?? "";

  async function token(): Promise<string> {
    if (!clientId || !secret) throw new PayPalError("PayPal is not configured", 0);
    const key = `${base}|${clientId}`;
    const cached = tokenCache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.token;
    const res = await fetchImpl(`${base}/v1/oauth2/token`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${secret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    if (!res.ok) throw new PayPalError(`PayPal token request failed (${res.status})`, res.status);
    const body = (await res.json()) as { access_token: string; expires_in: number };
    tokenCache.set(key, { token: body.access_token, expiresAt: Date.now() + (body.expires_in - 60) * 1000 });
    return body.access_token;
  }

  async function call(method: string, path: string, body?: Json, extra: Record<string, string> = {}) {
    const res = await fetchImpl(`${base}${path}`, {
      method,
      headers: { Authorization: `Bearer ${await token()}`, "Content-Type": "application/json", ...extra },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json().catch(() => ({}))) as Json & { name?: string; details?: { issue?: string }[] };
    if (!res.ok) {
      const issue = json.details?.[0]?.issue ?? json.name;
      throw new PayPalError(`PayPal ${method} ${path} failed (${res.status}${issue ? ` ${issue}` : ""})`, res.status, issue);
    }
    return json;
  }

  return {
    async createOrder({ amountCents, customId, invoiceId, description }) {
      const order = await call(
        "POST",
        "/v2/checkout/orders",
        {
          intent: "CAPTURE",
          purchase_units: [
            {
              amount: { currency_code: "USD", value: centsToPaypal(amountCents) },
              custom_id: customId,
              invoice_id: invoiceId,
              description,
            },
          ],
        },
        { "PayPal-Request-Id": invoiceId },
      );
      return { id: String(order.id) };
    },

    async captureOrder(orderId) {
      const path = `/v2/checkout/orders/${encodeURIComponent(orderId)}`;
      try {
        return readCapture(await call("POST", `${path}/capture`, {}));
      } catch (error) {
        if (error instanceof PayPalError && error.issue === "ORDER_ALREADY_CAPTURED") {
          return readCapture(await call("GET", path));
        }
        throw error;
      }
    },

    async verifyWebhook(headers, rawBody) {
      const webhookId = env.PAYPAL_WEBHOOK_ID;
      const values = WEBHOOK_HEADERS.map(([field, header]) => [field, headers.get(header)] as const);
      if (!webhookId || values.some(([, v]) => !v)) return false;
      let event: unknown;
      try {
        event = JSON.parse(rawBody);
      } catch {
        return false;
      }
      const res = await call("POST", "/v1/notifications/verify-webhook-signature", {
        ...Object.fromEntries(values),
        webhook_id: webhookId,
        webhook_event: event,
      });
      return res.verification_status === "SUCCESS";
    },
  };
}
