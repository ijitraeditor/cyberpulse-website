"use client";

import { startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { ImageField } from "@/components/admin/ImageField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { CommitteeMember } from "@/db/schema";
import { COMMITTEE_GROUPS, COMMITTEE_HEADINGS } from "@/lib/committee";
import { saveMember, type MemberFormState } from "./actions";

const TEXT_FIELDS = [
  { name: "name", label: "Name", max: 160 },
  { name: "title", label: "Title", max: 160 },
  { name: "affiliation", label: "Affiliation", max: 255 },
  { name: "country", label: "Country", max: 120 },
] as const;

/** Adds a member, or edits `member` when given. */
export function MemberForm({ member, onSaved }: { member?: CommitteeMember; onSaved?: () => void }) {
  // Frozen at mount: a revalidated page must not swap defaults under an open form.
  const [initial] = useState(member);
  const [state, action, pending] = useActionState<MemberFormState, FormData>(
    saveMember.bind(null, initial?.id ?? null),
    null,
  );
  const errors = state && !state.ok ? state.errors : {};
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();

  useEffect(() => {
    if (!state?.ok) return;
    toast.success(initial ? "Member saved" : "Member added");
    if (!initial) formRef.current?.reset();
    onSaved?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per result
  }, [state]);

  const field = (name: string) => ({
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
        <Label htmlFor={`${id}-group`}>Group</Label>
        <select
          {...field("group")}
          defaultValue={initial?.group ?? "organizing"}
          className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          {COMMITTEE_GROUPS.map((g) => (
            <option key={g} value={g}>
              {COMMITTEE_HEADINGS[g]}
            </option>
          ))}
        </select>
        {error("group")}
      </div>
      {TEXT_FIELDS.map((f) => (
        <div key={f.name} className="space-y-1.5">
          <Label htmlFor={`${id}-${f.name}`}>{f.label}</Label>
          <Input {...field(f.name)} maxLength={f.max} defaultValue={initial?.[f.name] ?? ""} />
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
        {pending ? "Saving…" : initial ? "Save changes" : "Add member"}
      </Button>
    </form>
  );
}
