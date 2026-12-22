"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updateUserRole } from "./actions";

/** Switches a user between the two roles. */
export function RoleButton({ id, name, role }: { id: number; name: string; role: "admin" | "editor" }) {
  const [pending, startTransition] = useTransition();
  const next = role === "admin" ? "editor" : "admin";

  function change() {
    startTransition(async () => {
      try {
        const result = await updateUserRole(id, next);
        if (result.ok) toast.success(`${name} is now an ${next}`);
        else toast.error(Object.values(result.errors).flat().join(" "));
      } catch {
        toast.error("Role change failed. Reload the page and try again.");
      }
    });
  }

  return (
    <Button
      variant="outline"
      size="sm"
      aria-label={`Make ${next}: ${name}`}
      // Stays focusable while saving, so keyboard users keep their place.
      disabled={pending}
      focusableWhenDisabled
      className="aria-disabled:opacity-50"
      onClick={change}
    >
      Make {next}
    </Button>
  );
}
