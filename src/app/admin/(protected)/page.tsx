import { Suspense } from "react";
import { requireRole } from "@/lib/auth-guard";

async function Dashboard() {
  await requireRole("admin", "editor");
  return <h1 className="font-heading text-2xl font-semibold text-navy">Dashboard</h1>;
}

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={null}>
      <Dashboard />
    </Suspense>
  );
}
