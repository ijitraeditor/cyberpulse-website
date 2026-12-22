import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { DataTable } from "@/components/admin/DataTable";
import { Button } from "@/components/ui/button";
import { listMessages, type ContactMessage } from "@/db/queries/messages";
import { requirePageRole } from "@/lib/require-page-role";
import { deleteMessage, markMessageRead } from "./actions";

export const metadata = { title: "Messages · CyberPulse admin" };

const received = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  dateStyle: "medium",
  timeStyle: "short",
});

/** Unread messages are bold, and also say so for people who can't see weight. */
function weight(m: ContactMessage, content: React.ReactNode) {
  return m.readAt ? content : <strong className="font-bold">{content}</strong>;
}

async function Messages() {
  await requirePageRole("admin");
  const messages = await listMessages();
  const unread = messages.filter((m) => !m.readAt).length;
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Messages</h1>
      <p className="mt-1 text-sm text-gray">{unread} unread</p>
      <div className="mt-4 rounded-xl border bg-white p-4">
        <DataTable
          caption="Contact messages, newest first"
          rows={messages}
          rowKey={(m) => m.id}
          empty="No messages yet."
          columns={[
            {
              header: "From",
              className: "whitespace-normal break-words align-top",
              cell: (m) =>
                weight(
                  m,
                  <>
                    {!m.readAt && <span className="sr-only">Unread: </span>}
                    {m.name}
                    <br />
                    <a href={`mailto:${m.email}`} className="underline underline-offset-4">
                      {m.email}
                    </a>
                  </>,
                ),
            },
            { header: "Subject", className: "whitespace-normal break-words align-top", cell: (m) => weight(m, m.subject) },
            {
              header: "Message",
              className: "min-w-64 max-w-md whitespace-pre-wrap break-words align-top",
              cell: (m) => m.message,
            },
            { header: "Received", className: "align-top", cell: (m) => received.format(m.createdAt) },
          ]}
          actions={(m) => (
            <>
              {!m.readAt && (
                <form action={markMessageRead.bind(null, m.id)}>
                  <Button type="submit" variant="outline" size="sm" aria-label={`Mark message from ${m.name} as read`}>
                    Mark read
                  </Button>
                </form>
              )}
              <ConfirmDelete itemName={`message from ${m.name}`} action={deleteMessage.bind(null, m.id)} />
            </>
          )}
        />
      </div>
    </>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={null}>
      <Messages />
    </Suspense>
  );
}
