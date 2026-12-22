"use client";

import { startTransition, useActionState, useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPasswordAction, type UserFormState } from "./actions";

export function ResetPassword({ id, name }: { id: number; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" size="sm" aria-label={`Reset password for ${name}`} />}>
        Reset password
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Reset password for {name}</DialogTitle>
        {/* Mounted only while open, so errors and typing don't outlive the dialog. */}
        <PasswordForm id={id} name={name} onSaved={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

function PasswordForm({ id, name, onSaved }: { id: number; name: string; onSaved: () => void }) {
  const [state, action, pending] = useActionState<UserFormState, FormData>(
    resetPasswordAction.bind(null, id),
    null,
  );
  const errors = state && !state.ok ? state.errors : {};
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const errorId = `${fieldId}-error`;

  useEffect(() => {
    if (!state?.ok) return;
    toast.success(`Password changed for ${name}`);
    onSaved();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per result
  }, [state]);

  return (
    <form
      action={action}
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => action(formData));
      }}
      className="space-y-4"
      noValidate
    >
      <div className="space-y-1.5">
        <Label htmlFor={fieldId}>New password</Label>
        <Input
          id={fieldId}
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={errors.password ? `${hintId} ${errorId}` : hintId}
        />
        <p id={hintId} className="text-sm text-muted-foreground">
          At least 12 characters.
        </p>
        <p id={errorId} aria-live="polite" className="text-sm text-destructive">
          {errors.password?.join(" ")}
        </p>
      </div>
      <p role="alert" className="text-sm text-destructive">
        {errors.form?.join(" ")}
      </p>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Set password"}
      </Button>
    </form>
  );
}
