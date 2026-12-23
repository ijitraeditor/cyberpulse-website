"use client";

import { startTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { submitVisaRequest, type VisaFormState } from "./actions";

const FIELDS = [
  { name: "passportName", label: "Name as in your passport", type: "text", autoComplete: "name" },
  { name: "nationality", label: "Nationality", type: "text", autoComplete: "off" },
  { name: "passportNumber", label: "Passport number", type: "text", autoComplete: "off" },
  { name: "dateOfBirth", label: "Date of birth", type: "date", autoComplete: "bday" },
  { name: "paperRef", label: "Paper ID or title (optional)", type: "text", autoComplete: "off" },
  { name: "embassy", label: "US embassy or consulate where you will apply", type: "text", autoComplete: "off" },
] as const;

export function VisaForm({ regNo, token }: { regNo: string; token: string }) {
  const [state, action, pending] = useActionState<VisaFormState, FormData>(submitVisaRequest.bind(null, regNo, token), null);
  const errors = state && !state.ok ? state.errors : {};
  if (state?.ok) {
    return (
      <p role="status" className="rounded-xl border bg-paper p-4 font-semibold text-navy">
        Request received. We will email your letter.
      </p>
    );
  }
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
      {FIELDS.map((f) => (
        <div key={f.name} className="space-y-1.5">
          <Label htmlFor={`visa-${f.name}`}>{f.label}</Label>
          <Input id={`visa-${f.name}`} name={f.name} type={f.type} autoComplete={f.autoComplete}
            aria-invalid={errors[f.name] ? true : undefined} aria-describedby={`visa-${f.name}-error`} />
          <p id={`visa-${f.name}-error`} aria-live="polite" className="text-sm text-destructive">{errors[f.name]?.join(" ")}</p>
        </div>
      ))}
      <p role="alert" className="text-sm text-destructive">{errors.form?.join(" ")}</p>
      <Button type="submit" disabled={pending}>{pending ? "Sending…" : "Send request"}</Button>
    </form>
  );
}
