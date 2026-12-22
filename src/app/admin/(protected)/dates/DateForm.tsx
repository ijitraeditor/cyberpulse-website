"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveDate, type DateFormState } from "./actions";

export type DateValues = { id: number; label: string; date: string; extended: boolean };

/** Adds a date, or edits `date` when given. */
export function DateForm({ date, onSaved }: { date?: DateValues; onSaved?: () => void }) {
  // Frozen at mount: a revalidated page must not swap defaults under an open form.
  const [initial] = useState(date);
  const [state, action, pending] = useActionState<DateFormState, FormData>(
    saveDate.bind(null, initial?.id ?? null),
    null,
  );
  const errors = state && !state.ok ? state.errors : {};
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();

  useEffect(() => {
    if (!state?.ok) return;
    toast.success(initial ? "Date saved" : "Date added");
    if (!initial) formRef.current?.reset();
    onSaved?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per result
  }, [state]);

  const field = (name: "label" | "date") => ({
    id: `${id}-${name}`,
    name,
    required: true,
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
      // Dispatching from onSubmit keeps the input; `action` still covers pre-hydration submits.
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => action(formData));
      }}
      className="space-y-4"
      noValidate
    >
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-label`}>Label</Label>
        <Input {...field("label")} maxLength={160} defaultValue={initial?.label ?? ""} />
        {error("label")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-date`}>Date</Label>
        <Input {...field("date")} type="date" defaultValue={initial?.date ?? ""} />
        {error("date")}
      </div>
      <div className="flex items-center gap-2">
        <input
          id={`${id}-extended`}
          name="extended"
          type="checkbox"
          defaultChecked={initial?.extended ?? false}
          className="size-4 accent-navy"
        />
        <Label htmlFor={`${id}-extended`}>Extended (shows an &ldquo;Extended&rdquo; badge)</Label>
      </div>
      {error("form")}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : initial ? "Save changes" : "Add date"}
      </Button>
    </form>
  );
}
