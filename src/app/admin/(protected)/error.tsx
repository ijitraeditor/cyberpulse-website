"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    typeof error === "object" && error !== null && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <div className="max-w-xl rounded-xl border bg-white p-6">
      <h1 className="font-heading text-2xl font-semibold text-navy">Something went wrong</h1>
      <p className="mt-2 text-sm">
        That action didn&apos;t finish, so your changes may not have been saved. Try again. If it keeps happening,{" "}
        <Link href="/admin/login" className="underline underline-offset-4">
          sign in again
        </Link>{" "}
        or send the reference below to your site developer.
      </p>
      {digest && <p className="mt-2 font-mono text-xs text-ink">Reference: {digest}</p>}
      <Button type="button" className="mt-4" onClick={() => retry()}>
        Try again
      </Button>
    </div>
  );
}
