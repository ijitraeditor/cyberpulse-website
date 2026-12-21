import { Suspense } from "react";
import { auth } from "@/auth";
import { AdminNav } from "@/components/admin/AdminNav";

export const metadata = { robots: { index: false, follow: false } };

async function Shell({ children }: { children: React.ReactNode }) {
  const session = await auth();
  // Unauthenticated visitors only ever reach /admin/login (proxy redirects the rest).
  if (!session?.user) return <>{children}</>;
  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink md:flex-row">
      <AdminNav role={session.user.role} name={session.user.name ?? ""} />
      <div className="flex-1 p-6">{children}</div>
    </div>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={null}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
