import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminNav } from "@/components/admin/AdminNav";

/** Defense in depth: re-checks the session even if the proxy is bypassed. */
export async function ProtectedShell({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/admin/login");
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink md:flex-row">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-gold focus:px-3 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <AdminNav role={session.user.role} name={session.user.name ?? ""} />
      <main id="main" tabIndex={-1} className="flex-1 p-6">
        {children}
      </main>
    </div>
  );
}
