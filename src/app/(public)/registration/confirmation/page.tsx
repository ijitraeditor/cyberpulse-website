import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/site/PageShell";
import { getSettingsStrict } from "@/db/queries/settings";
import { formatUsd } from "@/lib/pricing";
import { formatPaidAt, money, paperLine, receiptLines } from "@/lib/registration/receipt";
import { getRegistrationForToken } from "@/lib/registration/service";

export const metadata: Metadata = {
  title: "Your registration · CyberPulse 2027",
  robots: { index: false, follow: false },
};

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

const PAID = new Set(["paid", "paid_offline", "partially_refunded"]);

/** /registration/confirmation?reg=CP27-0001&t=…: a query string, so the route stays static (Header reads usePathname). */
async function Confirmation({ searchParams }: Props) {
  const { reg: regNo, t } = await searchParams;
  const reg = typeof regNo === "string" && typeof t === "string" ? await getRegistrationForToken(regNo, t) : null;
  if (!reg) notFound();
  const settings = await getSettingsStrict();
  const paid = PAID.has(reg.status);
  const visaHref = `/registration/visa?reg=${encodeURIComponent(reg.regNo!)}&t=${encodeURIComponent(t as string)}`;

  return (
    <>
      <h2 className="font-heading text-2xl font-semibold text-navy">
        {paid
          ? "You're registered"
          : reg.status === "pending" && reg.paymentMethod === "bank_transfer"
            ? "Registration saved, payment pending"
            : reg.status === "pending"
              ? "We are confirming your payment."
              : "This registration is not active"}
      </h2>
      <dl className="mt-6 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
        <dt className="font-semibold">Registration number</dt>
        <dd>{reg.regNo}</dd>
        <dt className="font-semibold">Name</dt>
        <dd>{reg.fullName}</dd>
        {reg.papers.length > 0 && (
          <>
            <dt className="font-semibold">Papers</dt>
            <dd>
              <ul>
                {reg.papers.map((p) => (
                  <li key={p.id}>{paperLine(p)}</li>
                ))}
              </ul>
            </dd>
          </>
        )}
        {receiptLines(reg).map((l) => (
          <div key={l.label} className="contents">
            <dt>{l.label}</dt>
            <dd className="tabular-nums">{money(l.cents)}</dd>
          </div>
        ))}
        <dt className="font-semibold">{paid ? "Total paid" : "Amount due"}</dt>
        <dd className="font-semibold tabular-nums">{formatUsd(reg.amountCents)}</dd>
        {paid && reg.paidAt && (
          <>
            <dt>Date paid</dt>
            <dd>{formatPaidAt(reg.paidAt)}</dd>
          </>
        )}
        {paid && (
          <>
            <dt>Payment</dt>
            <dd>{reg.paypalCaptureId ? `PayPal, transaction ${reg.paypalCaptureId}` : "Bank transfer"}</dd>
          </>
        )}
      </dl>

      {!paid && reg.status === "pending" && reg.paymentMethod === "bank_transfer" && (
        <section aria-labelledby="bank" className="mt-8 rounded-xl border bg-paper p-4">
          <h3 id="bank" className="font-heading text-lg font-semibold text-navy">How to pay</h3>
          <p className="mt-2">Quote {reg.regNo} as the payment reference.</p>
          <p className="mt-2 whitespace-pre-line">
            {settings.bankTransferDetails ?? "Bank details will be emailed to you by the organizers."}
          </p>
        </section>
      )}

      {paid && reg.needsVisa && (
        <p className="mt-8">
          <Link href={visaHref} className="font-semibold text-navy underline underline-offset-4">
            Request your visa invitation letter
          </Link>
        </p>
      )}

      <p className="mt-8 text-sm text-muted-foreground">
        We have emailed this to {reg.email}. Keep this page&apos;s address private: it shows your registration.
      </p>
    </>
  );
}

export default function ConfirmationPage(props: Props) {
  return (
    <PageShell title="Your registration" intro="CyberPulse 2027 registration details." crumb="registration">
      <Suspense fallback={null}>
        <Confirmation {...props} />
      </Suspense>
    </PageShell>
  );
}
