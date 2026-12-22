"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type DeleteResult = { ok: true } | { ok: false; errors: Record<string, string[]> };

/**
 * A "Delete" button that asks first. From a server page pass a bound server
 * action, e.g. `action={deleteThing.bind(null, id)}`.
 */
export function ConfirmDelete({
  itemName,
  action,
}: {
  itemName: string;
  action: () => Promise<DeleteResult>;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function confirm() {
    setError("");
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) {
          setError(Object.values(result.errors).flat().join(" "));
          return;
        }
        toast.success(`Deleted ${itemName}`);
        setOpen(false);
        // The row and its trigger are gone, so give keyboard users a place to land.
        document.getElementById("main")?.focus();
      } catch {
        setError("Delete failed. Reload the page and try again.");
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next, details) => {
        // Closing mid-delete would hide a failure, so Escape, Cancel and Close wait.
        if (pending) return details.cancel();
        setOpen(next);
        setError("");
      }}
    >
      <DialogTrigger render={<Button variant="destructive" size="sm" aria-label={`Delete ${itemName}`} />}>
        Delete
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Delete {itemName}?</DialogTitle>
        <DialogDescription>This cannot be undone.</DialogDescription>
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />} disabled={pending}>
            Cancel
          </DialogClose>
          <Button variant="destructive" onClick={confirm} disabled={pending}>
            {pending ? "Deleting…" : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
