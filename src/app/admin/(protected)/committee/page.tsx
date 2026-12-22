import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { DataTable } from "@/components/admin/DataTable";
import { listCommitteeByGroupUncached } from "@/db/queries/committee";
import { requireRole } from "@/lib/auth-guard";
import { COMMITTEE_GROUPS, COMMITTEE_HEADINGS } from "@/lib/committee";
import { deleteMember } from "./actions";
import { EditMember } from "./EditMember";
import { MemberForm } from "./MemberForm";
import { ReorderButtons } from "./ReorderButtons";

async function CommitteeEditor() {
  await requireRole("admin", "editor");
  const groups = await listCommitteeByGroupUncached();
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Committee</h1>
      {COMMITTEE_GROUPS.map((group) => {
        const members = groups[group];
        const ids = members.map((m) => m.id);
        return (
          <section key={group} aria-labelledby={`group-${group}`} className="mt-6">
            <h2 id={`group-${group}`} className="mb-2 font-heading text-lg font-semibold text-navy">
              {COMMITTEE_HEADINGS[group]}
            </h2>
            <div className="rounded-xl border bg-white p-4">
              <DataTable
                caption={`${COMMITTEE_HEADINGS[group]}, in display order`}
                rows={members}
                rowKey={(m) => m.id}
                empty="No members yet."
                columns={[
                  { header: "Name", cell: (m) => m.name, className: "whitespace-normal" },
                  { header: "Affiliation", cell: (m) => m.affiliation, className: "whitespace-normal" },
                  { header: "Photo", cell: (m) => (m.photoPath ? "Yes" : "No") },
                ]}
                actions={(m) => (
                  <>
                    <ReorderButtons group={group} ids={ids} index={ids.indexOf(m.id)} name={m.name} />
                    <EditMember member={m} />
                    <ConfirmDelete itemName={m.name} action={deleteMember.bind(null, m.id)} />
                  </>
                )}
              />
            </div>
          </section>
        );
      })}
      <section aria-labelledby="add-member" className="mt-8 max-w-xl">
        <h2 id="add-member" className="mb-4 font-heading text-lg font-semibold text-navy">
          Add a member
        </h2>
        <MemberForm />
      </section>
    </>
  );
}

export default function CommitteePage() {
  return (
    <Suspense fallback={null}>
      <CommitteeEditor />
    </Suspense>
  );
}
