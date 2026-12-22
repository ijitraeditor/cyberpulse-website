"use client";

import { startTransition, useActionState, useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { TIER_LABELS, type SponsorTierName } from "@/lib/sponsors";
import { saveTierAction, type SponsorFormState } from "./actions";

export function TierForm({
  name,
  benefits,
  priceText,
}: {
  name: SponsorTierName;
  benefits: string;
  priceText: string;
}) {
  const [state, action, pending] = useActionState<SponsorFormState, FormData>(
    saveTierAction.bind(null, name),
    null,
  );
  const errors = state && !state.ok ? state.errors : {};
  // Frozen at mount: a revalidated page must not swap defaults under the form.
  const [initial] = useState({ benefits, priceText });
  const id = useId();
  const label = TIER_LABELS[name];

  useEffect(() => {
    if (state?.ok) toast.success(`${label} tier saved`);
  }, [state, label]);

  const error = (field: string) => (
    <p id={`${id}-${field}-error`} aria-live="polite" className="text-sm text-destructive">
      {errors[field]?.join(" ")}
    </p>
  );
  const invalid = (field: string) => ({
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${id}-${field}-error` : undefined,
  });

  return (
    <form
      action={action}
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => action(formData));
      }}
      className="space-y-3 rounded-xl border bg-white p-4"
      noValidate
    >
      <h3 className="font-heading font-semibold text-navy">{label}</h3>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-benefits`}>{label} benefits (one per line)</Label>
        <Textarea
          id={`${id}-benefits`}
          name="benefits"
          rows={5}
          required
          maxLength={2000}
          defaultValue={initial.benefits}
          {...invalid("benefits")}
        />
        {error("benefits")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-priceText`}>{label} price (optional)</Label>
        <Input
          id={`${id}-priceText`}
          name="priceText"
          maxLength={120}
          defaultValue={initial.priceText}
          {...invalid("priceText")}
        />
        {error("priceText")}
      </div>
      {error("form")}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : `Save ${label}`}
      </Button>
    </form>
  );
}
