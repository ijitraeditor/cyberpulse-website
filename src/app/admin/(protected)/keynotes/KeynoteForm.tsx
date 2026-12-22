"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { ImageField } from "@/components/admin/ImageField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Keynote } from "@/db/schema";
import { utcToNyWall } from "@/lib/time";
import { saveKeynote, type KeynoteFormState } from "./actions";

const TEXT_FIELDS = [
  { name: "name", label: "Speaker name", max: 160, required: true },
  { name: "affiliation", label: "Affiliation", max: 255, required: true },
  { name: "talkTitle", label: "Talk title", max: 255, required: true },
] as const;

const TIME_FIELDS = [
  { name: "startsAt", label: "Talk starts (US Eastern time)" },
  { name: "endsAt", label: "Talk ends (US Eastern time)" },
] as const;

const LONG_FIELDS = [
  { name: "bio", label: "Short bio (optional)" },
  { name: "abstract", label: "Talk abstract (optional)" },
] as const;

/** Adds a keynote speaker, or edits `keynote` when given. */
export function KeynoteForm({ keynote, onSaved }: { keynote?: Keynote; onSaved?: () => void }) {
  // Frozen at mount: a revalidated page must not swap defaults under an open form.
  const [initial] = useState(keynote);
  const [state, action, pending] = useActionState<KeynoteFormState, FormData>(
    saveKeynote.bind(null, initial?.id ?? null),
    null,
  );
  const errors = state && !state.ok ? state.errors : {};
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();

  useEffect(() => {
    if (!state?.ok) return;
    toast.success(initial ? "Speaker saved" : "Speaker added");
    if (!initial) formRef.current?.reset();
    onSaved?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per result
  }, [state]);

  const field = (name: string, required = false) => ({
    id: `${id}-${name}`,
    name,
    required,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": [errors[name] ? `${id}-${name}-error` : "", name.endsWith("At") ? `${id}-time-hint` : ""]
      .filter(Boolean)
      .join(" ") || undefined,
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
      {TEXT_FIELDS.map((f) => (
        <div key={f.name} className="space-y-1.5">
          <Label htmlFor={`${id}-${f.name}`}>{f.label}</Label>
          <Input {...field(f.name, f.required)} maxLength={f.max} defaultValue={initial?.[f.name] ?? ""} />
          {error(f.name)}
        </div>
      ))}
      <fieldset className="space-y-3">
        <legend className="text-sm font-medium">Talk time</legend>
        <p id={`${id}-time-hint`} className="text-sm text-muted-foreground">
          Enter the time at the venue in Pennsylvania. The site also shows it in India time (IST). Leave both
          empty while the time is not set.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {TIME_FIELDS.map((f) => (
            <div key={f.name} className="space-y-1.5">
              <Label htmlFor={`${id}-${f.name}`}>{f.label}</Label>
              <Input {...field(f.name)} type="datetime-local" defaultValue={utcToNyWall(initial?.[f.name])} />
              {error(f.name)}
            </div>
          ))}
        </div>
      </fieldset>
      {LONG_FIELDS.map((f) => (
        <div key={f.name} className="space-y-1.5">
          <Label htmlFor={`${id}-${f.name}`}>{f.label}</Label>
          <Textarea {...field(f.name)} maxLength={3000} rows={4} defaultValue={initial?.[f.name] ?? ""} />
          {error(f.name)}
        </div>
      ))}
      <ImageField
        name="photo"
        altName="photoAlt"
        defaultPath={initial?.photoPath}
        defaultAlt={initial?.photoAlt ?? ""}
        errors={{ file: errors.photo?.join(" "), alt: errors.photoAlt?.join(" ") }}
      />
      {error("form")}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : initial ? "Save changes" : "Add speaker"}
      </Button>
    </form>
  );
}
