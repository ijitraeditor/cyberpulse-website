import Link from "next/link";
import { Suspense } from "react";
import { DataTable } from "@/components/admin/DataTable";
import { listVisaRequests } from "@/db/queries/visa";
import { requirePageRole } from "@/lib/require-page-role";
import { ConfirmAction } from "../registrations/[id]/ConfirmAction";
import { markLetterSentAction } from "./actions";

async function VisaList() {
  await requirePageRole("admin");
  const rows = await listVisaRequests();
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Visa letters</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Paid registrants who asked for an invitation letter. Mark each one once the letter is sent.
      </p>
      <p className="mt-4 text-sm">
        <a href="/admin/visa/export" className="underline underline-offset-4">Export CSV</a>
      </p>
      <div className="mt-3 rounded-xl border bg-white p-4">
        <DataTable
          caption="Visa letter requests, newest first"
          rows={rows}
          rowKey={(r) => r.id}
          empty="No requests yet."
          columns={[
            {
              header: "Reg no",
              cell: (r) => (
                <Link href={`/admin/registrations/${r.registrationId}`} className="underline underline-offset-4">{r.regNo}</Link>
              ),
            },
            { header: "Passport name", cell: (r) => r.passportName, className: "whitespace-normal" },
            { header: "Nationality", cell: (r) => r.nationality },
            { header: "Embassy", cell: (r) => r.embassy, className: "whitespace-normal" },
            { header: "Status", cell: (r) => (r.status === "letter_sent" ? "Letter sent" : "Requested") },
          ]}
          actions={(r) =>
            r.status === "requested" ? (
              <ConfirmAction label="Mark letter sent" title={`Letter sent to ${r.passportName}?`}
                description="Mark this once you have emailed the signed letter." done="Marked as sent"
                action={markLetterSentAction.bind(null, r.id)} />
            ) : null
          }
        />
      </div>
    </>
  );
}

export default function VisaAdminPage() {
  return (
    <Suspense fallback={null}>
      <VisaList />
    </Suspense>
  );
}
