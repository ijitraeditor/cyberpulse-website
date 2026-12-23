/** A stand-in for PayPal's REST API during e2e runs (PAYPAL_API_BASE=http://localhost:3401). */
import { createServer } from "node:http";

type Order = { amount: string; customId: string };
const orders = new Map<string, Order>();
let n = 0;

function read(req: import("node:http").IncomingMessage): Promise<string> {
  return new Promise((resolve) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => resolve(body));
  });
}

const server = createServer(async (req, res) => {
  const send = (status: number, body: unknown) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };
  const url = req.url ?? "";
  const body = await read(req);
  if (req.method === "GET" && url === "/health") return send(200, { ok: true });
  if (req.method === "POST" && url === "/v1/oauth2/token") return send(200, { access_token: "FAKE", expires_in: 3600 });
  if (req.method === "POST" && url === "/v2/checkout/orders") {
    const unit = JSON.parse(body).purchase_units[0];
    const id = `ORDER-${++n}`;
    orders.set(id, { amount: unit.amount.value, customId: unit.custom_id });
    return send(201, { id, status: "CREATED" });
  }
  const capture = /^\/v2\/checkout\/orders\/([^/]+)\/capture$/.exec(url);
  if (req.method === "POST" && capture) {
    const o = orders.get(capture[1]);
    if (!o) return send(404, { name: "RESOURCE_NOT_FOUND" });
    return send(201, {
      id: capture[1],
      status: "COMPLETED",
      payer: { email_address: "buyer@example.test" },
      purchase_units: [
        { payments: { captures: [{ id: `CAP-${capture[1].replace("ORDER-", "")}`, status: "COMPLETED", custom_id: o.customId, amount: { currency_code: "USD", value: o.amount } }] } },
      ],
    });
  }
  if (req.method === "POST" && url === "/v1/notifications/verify-webhook-signature") {
    return send(200, { verification_status: "SUCCESS" });
  }
  send(404, { name: "NOT_FOUND" });
});

server.listen(3401, () => console.log("fake PayPal on :3401"));
