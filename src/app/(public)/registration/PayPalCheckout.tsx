"use client";

import { PayPalButtons, PayPalScriptProvider } from "@paypal/react-paypal-js/sdk-v5";
import { useRef } from "react";
import type { FormFail } from "./RegistrationForm";

/**
 * PayPal buttons. The order is created and captured by our own server routes,
 * which compute the amount; the browser only passes the form along.
 */
export function PayPalCheckout({
  clientId,
  getPayload,
  onStart,
  onFail,
  onDone,
}: {
  clientId: string;
  getPayload: () => Record<string, unknown>;
  onStart: () => void;
  onFail: (f: FormFail) => void;
  onDone: (regNo: string, token: string) => void;
}) {
  const pending = useRef<{ regNo: string; token: string } | null>(null);
  // PayPal reports our own refusal through onError too; the form already shows why.
  const refused = useRef(false);
  return (
    <PayPalScriptProvider options={{ clientId, currency: "USD", intent: "capture" }}>
      <PayPalButtons
        style={{ layout: "vertical", label: "pay" }}
        createOrder={async () => {
          onStart();
          refused.current = false;
          const res = await fetch("/api/paypal/create-order", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(getPayload()),
          });
          const body = await res.json().catch(() => ({ message: "Registration could not be submitted." }));
          if (!res.ok) {
            onFail(body);
            refused.current = true;
            throw new Error("Registration refused");
          }
          pending.current = { regNo: body.regNo, token: body.token };
          return body.orderId as string;
        }}
        onApprove={async (data, actions) => {
          const res = await fetch("/api/paypal/capture-order", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ orderId: data.orderID }),
          });
          const body = await res.json().catch(() => ({}));
          if (res.ok && pending.current) return onDone(body.regNo, pending.current.token);
          if (body.restart) {
            // A declined card: show the message and reopen PayPal so another source can be picked.
            onFail({ message: body.message });
            return actions.restart();
          }
          onFail({ message: body.message ?? "We could not confirm your payment. Please contact us before paying again." });
        }}
        onError={() => {
          if (refused.current) return;
          onFail({ message: "PayPal could not start. Please try again, or pay by bank transfer." });
        }}
      />
    </PayPalScriptProvider>
  );
}
