import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { DataTable } from "@/components/admin/DataTable";
import { listKeynotesUncached } from "@/db/queries/keynotes";
import { requireRole } from "@/lib/auth-guard";
import { formatTalkTime } from "@/lib/time";
import { deleteKeynote } from "./actions";
import { EditKeynote } from "./EditKeynote";
import { KeynoteForm } from "./KeynoteForm";
import { ReorderButtons } from "./ReorderButtons";

async function KeynotesEditor() {
  await requireRole("admin", "editor");
  const speakers = await listKeynotesUncached();
  const ids = speakers.map((k) => k.id);
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Keynotes</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Speakers appear on the public Keynotes page in this order. Until you add one, it says speakers are
        announced in April 2027.
      </p>
      <div className="mt-6 rounded-xl border bg-white p-4">
        <DataTable
          caption="Keynote speakers, in display order"
          rows={speakers}
          rowKey={(k) => k.id}
          empty="No speakers yet."
          columns={[
            { header: "Speaker", cell: (k) => k.name, className: "whitespace-normal" },
            { header: "Talk", cell: (k) => k.talkTitle, className: "whitespace-normal" },
            {
              header: "Time (ET)",
              cell: (k) => (k.startsAt ? formatTalkTime(k.startsAt, k.endsAt).eastern : "Not set"),
              className: "whitespace-normal",
            },
            { header: "Photo", cell: (k) => (k.photoPath ? "Yes" : "No") },
          ]}
          actions={(k) => (
            <>
              <ReorderButtons ids={ids} index={ids.indexOf(k.id)} name={k.name} />
              <EditKeynote keynote={k} />
              <ConfirmDelete itemName={k.name} action={deleteKeynote.bind(null, k.id)} />
            </>
          )}
        />
      </div>
      <section aria-labelledby="add-speaker" className="mt-8 max-w-xl">
        <h2 id="add-speaker" className="mb-4 font-heading text-lg font-semibold text-navy">
          Add a speaker
        </h2>
        <KeynoteForm />
      </section>
    </>
  );
}

export default function KeynotesAdminPage() {
  return (
    <Suspense fallback={null}>
      <KeynotesEditor />
    </Suspense>
  );
}
