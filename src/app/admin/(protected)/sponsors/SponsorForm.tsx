"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { ImageField } from "@/components/admin/ImageField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Sponsor } from "@/db/schema";
import { SPONSOR_TIERS, TIER_LABELS } from "@/lib/sponsors";
import { saveSponsor, type SponsorFormState } from "./actions";

/** Adds a sponsor, or edits `sponsor` when given. */
export function SponsorForm({ sponsor, onSaved }: { sponsor?: Sponsor; onSaved?: () => void }) {
  // Frozen at mount: a revalidated page must not swap defaults under an open form.
  const [initial] = useState(sponsor);
  const [state, action, pending] = useActionState<SponsorFormState, FormData>(
    saveSponsor.bind(null, initial?.id ?? null),
    null,
  );
  const errors = state && !state.ok ? state.errors : {};
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();

  useEffect(() => {
    if (!state?.ok) return;
    toast.success(initial ? "Sponsor saved" : "Sponsor added");
    if (!initial) formRef.current?.reset();
    onSaved?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per result
  }, [state]);

  const field = (name: string) => ({
    id: `${id}-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
  });
  const error = (name: string) => (
    <p id={`${id}-${name}-error`} aria-live="polite" className="text-sm text-destructive">
      {errors[name]?.join(" ")}
    </p>
  );

  return (
    <form
      ref={formRef}
      action={action}
      // React 19 resets uncontrolled fields after a form action, even a failed one.
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => action(formData));
      }}
      className="space-y-4"
      noValidate
    >
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-tier`}>Tier</Label>
        <select
          {...field("tier")}
          defaultValue={initial?.tier ?? "gold"}
          className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {SPONSOR_TIERS.map((t) => (
            <option key={t} value={t}>
              {TIER_LABELS[t]}
            </option>
          ))}
        </select>
        {error("tier")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-name`}>Name</Label>
        <Input {...field("name")} required maxLength={160} defaultValue={initial?.name ?? ""} />
        {error("name")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-url`}>Website (optional)</Label>
        <Input {...field("url")} type="url" maxLength={500} defaultValue={initial?.url ?? ""} />
        {error("url")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-sortOrder`}>Display order within the tier (optional)</Label>
        <Input {...field("sortOrder")} type="number" min={0} max={9999} defaultValue={initial?.sortOrder ?? ""} />
        {error("sortOrder")}
      </div>
      <ImageField
        name="logo"
        altName="logoAlt"
        defaultPath={initial?.logoPath}
        defaultAlt={initial?.logoAlt ?? ""}
        errors={{ file: errors.logo?.join(" "), alt: errors.logoAlt?.join(" ") }}
      />
      {error("form")}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : initial ? "Save changes" : "Add sponsor"}
      </Button>
    </form>
  );
}
