import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { DataTable } from "@/components/admin/DataTable";
import { listUsers } from "@/db/queries/users";
import { requirePageRole } from "@/lib/require-page-role";
import { deleteUser } from "./actions";
import { ResetPassword } from "./ResetPassword";
import { RoleButton } from "./RoleButton";
import { UserForm } from "./UserForm";

export const metadata = { title: "Users · CyberPulse admin" };

async function Users() {
  const me = await requirePageRole("admin");
  const users = await listUsers();
  const isMe = (id: number) => String(id) === me.id;
  const iAmOwner = users.some((u) => u.owner && isMe(u.id));
  // Only the owner may change another admin's account (the server enforces this too).
  const canManage = (u: (typeof users)[number]) => isMe(u.id) || iAmOwner || u.role !== "admin";
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Users</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink">
        The owner is the first admin account. Only the owner can demote, delete or reset the password of another
        admin.
      </p>
      <div className="mt-4 rounded-xl border bg-white p-4">
        <DataTable
          caption="Admin users, by name"
          rows={users}
          rowKey={(u) => u.id}
          columns={[
            { header: "Name", cell: (u) => (isMe(u.id) ? `${u.name} (you)` : u.name), className: "whitespace-normal" },
            { header: "Email", cell: (u) => u.email, className: "whitespace-normal break-all" },
            { header: "Role", cell: (u) => (u.owner ? "admin (owner)" : u.role) },
          ]}
          actions={(u) =>
            canManage(u) && (
            <>
              <ResetPassword id={u.id} name={u.name} />
              {/* You can't demote or delete yourself, so those are not offered. */}
              {!isMe(u.id) && (
                <>
                  <RoleButton id={u.id} name={u.name} role={u.role} />
                  <ConfirmDelete itemName={u.name} action={deleteUser.bind(null, u.id)} />
                </>
              )}
            </>
            )
          }
        />
      </div>
      <section aria-labelledby="add-user" className="mt-8 max-w-xl">
        <h2 id="add-user" className="mb-4 font-heading text-lg font-semibold text-navy">
          Add a user
        </h2>
        <UserForm />
      </section>
    </>
  );
}

export default function UsersPage() {
  return (
    <Suspense fallback={null}>
      <Users />
    </Suspense>
  );
}
