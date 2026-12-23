"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Paper } from "@/db/schema";
import { savePaper, type PaperFormState } from "./actions";

const FIELDS = [
  { name: "paperId", label: "Paper ID" },
  { name: "title", label: "Title" },
  { name: "authors", label: "Authors" },
  { name: "authorEmails", label: "Author emails" },
  { name: "track", label: "Track" },
] as const;

export function PaperForm({ paper }: { paper?: Paper }) {
  const [state, action, pending] = useActionState<PaperFormState, FormData>(
    savePaper.bind(null, paper?.id ?? null),
    null,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const errors = state && !state.ok ? state.errors : {};
  useEffect(() => {
    if (!state?.ok) return;
    toast.success(paper ? "Paper saved" : "Paper added");
    if (!paper) formRef.current?.reset();
  }, [state, paper]);
  const prefix = paper ? `paper-${paper.id}-` : "new-paper-";
  return (
    <form
      ref={formRef}
      action={action}
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => action(formData));
      }}
      className="space-y-3"
      noValidate
    >
      {FIELDS.map((f) => (
        <div key={f.name} className="space-y-1">
          <Label htmlFor={prefix + f.name}>{f.label}</Label>
          <Input id={prefix + f.name} name={f.name} defaultValue={paper ? (paper[f.name] ?? "") : ""}
            aria-invalid={errors[f.name] ? true : undefined} aria-describedby={`${prefix}${f.name}-error`} />
          <p id={`${prefix}${f.name}-error`} aria-live="polite" className="text-sm text-destructive">
            {errors[f.name]?.join(" ")}
          </p>
        </div>
      ))}
      <p role="alert" className="text-sm text-destructive">{errors.form?.join(" ")}</p>
      <Button type="submit" disabled={pending}>{pending ? "Saving…" : paper ? "Save paper" : "Add paper"}</Button>
    </form>
  );
}
