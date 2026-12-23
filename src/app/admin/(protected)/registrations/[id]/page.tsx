import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { findRegistration } from "@/db/queries/registrations";
import { requirePageRole } from "@/lib/require-page-role";
import { CATEGORY_LABELS, formatUsd, MODE_LABELS } from "@/lib/pricing";
import { STATUS_LABELS } from "@/lib/registration/labels";
import { formatPaidAt, money, paperLine, receiptLines } from "@/lib/registration/receipt";
import { papersFor } from "@/lib/registration/service";
import { cancelAction, markPaidOfflineAction } from "../actions";
import { ConfirmAction } from "./ConfirmAction";
import { RefundForm, RegistrationEditForm } from "./RegistrationEditForm";

type Params = Promise<{ id: string }>;

async function Detail({ params }: { params: Params }) {
  await requirePageRole("admin");
  const reg = await findRegistration(Number((await params).id));
  if (!reg) notFound();
  const linked = await papersFor(reg.id);
  const facts: [string, string][] = [
    ["Status", STATUS_LABELS[reg.status]],
    ["Payment method", reg.paymentMethod === "paypal" ? "PayPal" : "Bank transfer"],
    ["Category", CATEGORY_LABELS[reg.category]],
    ["Attendance", MODE_LABELS[reg.mode]],
    ["Amount", formatUsd(reg.amountCents)],
    ...(reg.refundedCents ? ([["Refunded", formatUsd(reg.refundedCents)]] as [string, string][]) : []),
    ["Paid", reg.paidAt ? formatPaidAt(reg.paidAt) : "Not yet"],
    ["PayPal order", reg.paypalOrderId ?? "None"],
    ["PayPal capture", reg.paypalCaptureId ?? "None"],
    ["Payer email", reg.payerEmail ?? "None"],
    ["Registered", formatPaidAt(reg.createdAt)],
  ];
  return (
    <>
      <p className="text-sm">
        <Link href="/admin/registrations" className="underline underline-offset-4">All registrations</Link>
      </p>
      <h1 className="mt-2 font-heading text-2xl font-semibold text-navy">
        {reg.regNo}: {reg.fullName}
      </h1>
      {reg.reviewNote && (
        <p role="note" className="mt-4 rounded-xl border border-gold bg-gold/10 p-4 text-sm">
          <strong className="font-semibold">Needs review:</strong> {reg.reviewNote}
        </p>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="payment" className="rounded-xl border bg-white p-4">
          <h2 id="payment" className="font-heading text-lg font-semibold text-navy">Payment</h2>
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            {facts.map(([k, v]) => (
              <div key={k} className="contents"><dt className="font-medium">{k}</dt><dd className="break-all">{v}</dd></div>
            ))}
          </dl>
          <h3 className="mt-4 font-semibold">Price</h3>
          <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-4 text-sm">
            {receiptLines(reg).map((l) => (
              <div key={l.label} className="contents"><dt>{l.label}</dt><dd className="tabular-nums">{money(l.cents)}</dd></div>
            ))}
          </dl>
          <div className="mt-4 flex flex-wrap gap-3">
            {reg.status === "pending" && (
              <>
                <ConfirmAction label="Mark paid (offline)" title={`Mark ${reg.regNo} as paid?`}
                  description={`Do this once ${formatUsd(reg.amountCents)} has arrived. The registrant gets a receipt by email.`}
                  done={`${reg.regNo} marked paid`} action={markPaidOfflineAction.bind(null, reg.id)} />
                <ConfirmAction label="Cancel" title={`Cancel ${reg.regNo}?`} destructive
                  description="The registration stops counting, and its papers can be registered again."
                  done={`${reg.regNo} cancelled`} action={cancelAction.bind(null, reg.id)} />
              </>
            )}
          </div>
          {(reg.status === "paid_offline" || (reg.status === "partially_refunded" && reg.paymentMethod === "bank_transfer")) && (
            <div className="mt-4"><RefundForm reg={reg} /></div>
          )}
          {reg.paymentMethod === "paypal" && reg.status !== "pending" && reg.status !== "cancelled" && (
            <p className="mt-4 text-sm text-muted-foreground">
              Refund PayPal payments in the PayPal dashboard. The refund appears here automatically.
            </p>
          )}
        </section>
        <section aria-labelledby="papers" className="rounded-xl border bg-white p-4">
          <h2 id="papers" className="font-heading text-lg font-semibold text-navy">Papers</h2>
          {linked.length ? (
            <ul className="mt-3 list-disc pl-5 text-sm">{linked.map((p) => <li key={p.id}>{paperLine(p)}</li>)}</ul>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">No papers.</p>
          )}
        </section>
      </div>
      <section aria-labelledby="details" className="mt-8 max-w-3xl">
        <h2 id="details" className="mb-4 font-heading text-lg font-semibold text-navy">Details</h2>
        <RegistrationEditForm reg={reg} />
      </section>
    </>
  );
}

export default function RegistrationDetailPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={null}>
      <Detail params={params} />
    </Suspense>
  );
}
