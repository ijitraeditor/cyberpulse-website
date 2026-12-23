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
import type { AdminResult } from "@/lib/registration/service";

/** A status change that asks first, e.g. "Mark paid (offline)". */
export function ConfirmAction({
  label,
  title,
  description,
  done,
  action,
  destructive = false,
}: {
  label: string;
  title: string;
  description: string;
  done: string;
  action: () => Promise<AdminResult>;
  destructive?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const variant = destructive ? "destructive" : "default";

  function confirm() {
    setError("");
    startTransition(async () => {
      try {
        const result = await action();
        if (!result.ok) {
          setError(Object.values(result.errors).flat().join(" "));
          return;
        }
        toast.success(done);
        setOpen(false);
      } catch {
        setError("That did not work. Reload the page and try again.");
      }
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next, details) => {
        if (pending) return details.cancel();
        setOpen(next);
        setError("");
      }}
    >
      <DialogTrigger render={<Button variant={variant} />}>{label}</DialogTrigger>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description}</DialogDescription>
        <p role="alert" className="text-sm text-destructive">{error}</p>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />} disabled={pending}>Cancel</DialogClose>
          <Button variant={variant} onClick={confirm} disabled={pending}>{pending ? "Working…" : label}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
