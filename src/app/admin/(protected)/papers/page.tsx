import Link from "next/link";
import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { DataTable } from "@/components/admin/DataTable";
import { listPapersWithCoverage } from "@/db/queries/papers";
import { requirePageRole } from "@/lib/require-page-role";
import { deletePaper } from "./actions";
import { ImportForm } from "./ImportForm";
import { PaperForm } from "./PaperForm";

type Search = Promise<{ [key: string]: string | string[] | undefined }>;

async function PapersEditor({ searchParams }: { searchParams: Search }) {
  await requirePageRole("admin");
  const notCovered = (await searchParams).notCovered === "1";
  const list = await listPapersWithCoverage({ notCovered });
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Accepted papers</h1>
      <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
        Registrants add these paper IDs on the registration form. A paper is covered once a paid registration
        includes it.
      </p>
      <section aria-labelledby="import-papers" className="mt-6 max-w-xl rounded-xl border bg-white p-4">
        <h2 id="import-papers" className="mb-3 font-heading text-lg font-semibold text-navy">Import from CMT</h2>
        <ImportForm />
      </section>
      <div className="mt-8 flex flex-wrap items-center gap-4 text-sm">
        {notCovered ? (
          <Link href="/admin/papers" className="underline underline-offset-4">Show all papers</Link>
        ) : (
          <Link href="/admin/papers?notCovered=1" className="underline underline-offset-4">Not covered only</Link>
        )}
        <a href={`/admin/papers/export${notCovered ? "?notCovered=1" : ""}`} className="underline underline-offset-4">
          Export CSV
        </a>
      </div>
      <div className="mt-3 rounded-xl border bg-white p-4">
        <DataTable
          caption={notCovered ? "Accepted papers not yet covered" : "Accepted papers"}
          rows={list}
          rowKey={(p) => p.id}
          empty={notCovered ? "Every paper is covered." : "No papers yet. Import the CSV from CMT."}
          columns={[
            { header: "Paper ID", cell: (p) => p.paperId },
            { header: "Title", cell: (p) => p.title, className: "whitespace-normal" },
            { header: "Track", cell: (p) => p.track ?? "", className: "whitespace-normal" },
            {
              header: "Covered by",
              cell: (p) =>
                p.coveredBy ? (
                  <Link href={`/admin/registrations?q=${encodeURIComponent(p.coveredBy)}`} className="underline underline-offset-4">
                    {p.coveredBy}
                  </Link>
                ) : (
                  "Not covered"
                ),
            },
          ]}
          actions={(p) => <ConfirmDelete itemName={`paper ${p.paperId}`} action={deletePaper.bind(null, p.id)} />}
        />
      </div>
      <section aria-labelledby="add-paper" className="mt-8 max-w-xl">
        <h2 id="add-paper" className="mb-4 font-heading text-lg font-semibold text-navy">Add a paper</h2>
        <PaperForm />
      </section>
    </>
  );
}

export default function PapersAdminPage({ searchParams }: { searchParams: Search }) {
  return (
    <Suspense fallback={null}>
      <PapersEditor searchParams={searchParams} />
    </Suspense>
  );
}
