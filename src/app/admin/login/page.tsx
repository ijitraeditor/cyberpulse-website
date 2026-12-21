import { Suspense } from "react";
import { LoginForm } from "./LoginForm";
import { safeNext } from "@/lib/safe-next";

export const metadata = { title: "Sign in · CyberPulse admin" };

async function LoginBody({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <LoginForm next={safeNext(next)} />;
}

export default function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-paper p-4">
      <div className="w-full max-w-sm rounded-xl bg-white p-6 shadow-sm ring-1 ring-navy/10">
        <h1 className="mb-6 font-heading text-2xl font-semibold text-navy">
          Admin sign in
        </h1>
        <Suspense fallback={null}>
          <LoginBody searchParams={searchParams as Promise<{ next?: string }>} />
        </Suspense>
      </div>
    </main>
  );
}
