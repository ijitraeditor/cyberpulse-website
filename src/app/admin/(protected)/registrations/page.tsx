import Link from "next/link";
import { Suspense } from "react";
import { DataTable } from "@/components/admin/DataTable";
import { filterToQuery, listRegistrations, parseRegistrationFilter } from "@/db/queries/registrations";
import { REGISTRATION_STATUSES } from "@/db/schema";
import { requirePageRole } from "@/lib/require-page-role";
import { CATEGORIES, CATEGORY_LABELS, formatUsd, MODE_LABELS, MODES } from "@/lib/pricing";
import { STATUS_LABELS } from "@/lib/registration/labels";
import { formatPaidAt } from "@/lib/registration/receipt";

type Search = Promise<{ [key: string]: string | string[] | undefined }>;


function Select({ name, label, value, options }: { name: string; label: string; value?: string; options: [string, string][] }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      {label}
      <select name={name} defaultValue={value ?? ""} className="h-9 rounded-md border bg-white px-2">
        <option value="">Any</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
}

async function RegistrationsList({ searchParams }: { searchParams: Search }) {
  await requirePageRole("admin");
  const filter = parseRegistrationFilter(await searchParams);
  const rows = await listRegistrations(filter);
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Registrations</h1>
      <form method="get" className="mt-6 flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4" role="search"
        aria-label="Filter registrations">
        <label className="flex flex-col gap-1 text-sm">
          Search name, email or reg number
          <input name="q" defaultValue={filter.q ?? ""} className="h-9 w-64 rounded-md border px-2" />
        </label>
        <Select name="status" label="Status" value={filter.status}
          options={REGISTRATION_STATUSES.map((s) => [s, STATUS_LABELS[s]])} />
        <Select name="category" label="Category" value={filter.category}
          options={CATEGORIES.map((c) => [c, CATEGORY_LABELS[c]])} />
        <Select name="mode" label="Attendance" value={filter.mode} options={MODES.map((m) => [m, MODE_LABELS[m]])} />
        <Select name="papers" label="Papers" value={filter.papers} options={[["yes", "Has papers"], ["no", "No papers"]]} />
        <Select name="visa" label="Visa letter" value={filter.visa} options={[["yes", "Needs a letter"]]} />
        <Select name="review" label="Needs review" value={filter.review} options={[["yes", "Has a note"]]} />
        <button type="submit" className="h-9 rounded-md bg-navy px-4 text-sm font-semibold text-white">Filter</button>
        <Link href="/admin/registrations" className="text-sm underline underline-offset-4">Clear</Link>
      </form>
      <p className="mt-4 flex flex-wrap gap-4 text-sm">
        <span>{rows.length} registration{rows.length === 1 ? "" : "s"}</span>
        <a href={`/admin/registrations/export${filterToQuery(filter)}`} className="underline underline-offset-4">Export CSV</a>
      </p>
      <div className="mt-3 rounded-xl border bg-white p-4">
        <DataTable
          caption="Registrations, newest first"
          rows={rows}
          rowKey={(r) => r.id}
          empty="No registrations match."
          columns={[
            {
              header: "Reg no",
              cell: (r) => (
                <Link href={`/admin/registrations/${r.id}`} className="font-semibold underline underline-offset-4">
                  {r.regNo}
                </Link>
              ),
            },
            { header: "Name", cell: (r) => r.fullName, className: "whitespace-normal" },
            { header: "Category", cell: (r) => CATEGORY_LABELS[r.category], className: "whitespace-normal" },
            { header: "Mode", cell: (r) => MODE_LABELS[r.mode] },
            { header: "Papers", cell: (r) => r.paperIds.length },
            { header: "Amount", cell: (r) => formatUsd(r.amountCents) },
            { header: "Status", cell: (r) => `${STATUS_LABELS[r.status]}${r.reviewNote ? " ⚠" : ""}` },
            { header: "Paid", cell: (r) => (r.paidAt ? formatPaidAt(r.paidAt) : ""), className: "whitespace-normal" },
          ]}
        />
      </div>
    </>
  );
}

export default function RegistrationsAdminPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={null}>
      <RegistrationsList searchParams={searchParams} />
    </Suspense>
  );
}
