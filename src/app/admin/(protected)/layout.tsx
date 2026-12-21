import { Suspense } from "react";
import { ProtectedShell } from "@/components/admin/ProtectedShell";

export default function ProtectedLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={null}>
      <ProtectedShell>{children}</ProtectedShell>
    </Suspense>
  );
}
