import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { DataTable } from "@/components/admin/DataTable";
import { listDatesUncached } from "@/db/queries/dates";
import { requireRole } from "@/lib/auth-guard";
import { formatCalendarDate } from "@/lib/time";
import { deleteDate } from "./actions";
import { DateForm } from "./DateForm";
import { EditDate } from "./EditDate";

async function DatesEditor() {
  await requireRole("admin", "editor");
  const dates = await listDatesUncached();
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Important dates</h1>
      <div className="mt-6 rounded-xl border bg-white p-4">
        <DataTable
          caption="Important dates, earliest first"
          rows={dates}
          rowKey={(d) => d.id}
          empty="No dates yet. Add the first one below."
          columns={[
            { header: "Date", cell: (d) => <time dateTime={d.date}>{formatCalendarDate(d.date)}</time> },
            { header: "Label", cell: (d) => d.label, className: "whitespace-normal" },
            { header: "Extended", cell: (d) => (d.extended ? "Yes" : "No") },
          ]}
          actions={(d) => (
            <>
              <EditDate date={d} />
              <ConfirmDelete itemName={d.label} action={deleteDate.bind(null, d.id)} />
            </>
          )}
        />
      </div>
      <section aria-labelledby="add-date" className="mt-8 max-w-xl">
        <h2 id="add-date" className="mb-4 font-heading text-lg font-semibold text-navy">
          Add a date
        </h2>
        <DateForm />
      </section>
    </>
  );
}

export default function DatesPage() {
  return (
    <Suspense fallback={null}>
      <DatesEditor />
    </Suspense>
  );
}
