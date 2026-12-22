import { redirect } from "next/navigation";
import { AdminNav } from "@/components/admin/AdminNav";
import { getCurrentUser } from "@/lib/auth-guard";

/** Defense in depth: re-checks the session even if the proxy is bypassed. */
export async function ProtectedShell({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink md:flex-row">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-gold focus:px-3 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <AdminNav role={user.role} name={user.name} />
      <main id="main" tabIndex={-1} className="flex-1 p-6">
        {children}
      </main>
    </div>
  );
}
