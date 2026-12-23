"use client";

import { startTransition, useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Registration } from "@/db/schema";
import { manualRefundAction, updateRegistrationDetails, type EditFormState } from "../actions";

const FIELDS = [
  ["fullName", "Full name"],
  ["email", "Email"],
  ["affiliation", "Affiliation"],
  ["jobTitle", "Job title"],
  ["country", "Country"],
  ["phone", "Phone"],
  ["ieeeMemberNo", "IEEE member number"],
  ["studentInstitution", "Institution"],
  ["studentId", "Student ID"],
  ["dietary", "Dietary needs"],
  ["accessibility", "Accessibility needs"],
] as const;

function submit(action: (f: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => action(formData));
  };
}

export function RegistrationEditForm({ reg }: { reg: Registration }) {
  const [state, action, pending] = useActionState<EditFormState, FormData>(
    updateRegistrationDetails.bind(null, reg.id),
    null,
  );
  const errors = state && !state.ok ? state.errors : {};
  useEffect(() => {
    if (state?.ok) toast.success("Registration saved");
  }, [state]);
  return (
    <form action={action} onSubmit={submit(action)} className="grid gap-4 sm:grid-cols-2" noValidate>
      {FIELDS.map(([name, label]) => (
        <div key={name} className="space-y-1">
          <Label htmlFor={`edit-${name}`}>{label}</Label>
          <Input id={`edit-${name}`} name={name} defaultValue={reg[name] ?? ""} aria-invalid={errors[name] ? true : undefined}
            aria-describedby={`edit-${name}-error`} />
          <p id={`edit-${name}-error`} aria-live="polite" className="text-sm text-destructive">{errors[name]?.join(" ")}</p>
        </div>
      ))}
      <label className="flex items-center gap-2 sm:col-span-2">
        <input type="checkbox" name="needsVisa" defaultChecked={reg.needsVisa} className="size-4" />
        Needs a visa invitation letter
      </label>
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor="edit-reviewNote">Note</Label>
        <Textarea id="edit-reviewNote" name="reviewNote" rows={3} defaultValue={reg.reviewNote ?? ""}
          aria-describedby="edit-reviewNote-hint" />
        <p id="edit-reviewNote-hint" className="text-sm text-muted-foreground">
          Payment problems and duplicate papers are noted here. Clear it once resolved.
        </p>
      </div>
      <p role="alert" className="text-sm text-destructive sm:col-span-2">{errors.form?.join(" ")}</p>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
      </div>
    </form>
  );
}

export function RefundForm({ reg }: { reg: Registration }) {
  const [state, action, pending] = useActionState<EditFormState, FormData>(manualRefundAction.bind(null, reg.id), null);
  const errors = state && !state.ok ? state.errors : {};
  useEffect(() => {
    if (state?.ok) toast.success("Refund recorded");
  }, [state]);
  return (
    <form action={action} onSubmit={submit(action)} className="flex flex-wrap items-end gap-3" noValidate>
      <div className="space-y-1">
        <Label htmlFor="refund">Refund amount (USD)</Label>
        <Input id="refund" name="refund" inputMode="decimal" className="w-36" aria-describedby="refund-hint refund-error"
          aria-invalid={errors.refund ? true : undefined} />
        <p id="refund-hint" className="text-sm text-muted-foreground">Total refunded so far, after you send it back.</p>
        <p id="refund-error" aria-live="polite" className="text-sm text-destructive">
          {[...(errors.refund ?? []), ...(errors.form ?? [])].join(" ")}
        </p>
      </div>
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Record refund"}</Button>
    </form>
  );
}
