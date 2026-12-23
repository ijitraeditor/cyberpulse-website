"use client";

import { startTransition, useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { importPapers, type ImportFormState } from "./actions";

export function ImportForm() {
  const [state, action, pending] = useActionState<ImportFormState, FormData>(importPapers, null);
  const errors = state && !state.ok ? state.errors : {};
  useEffect(() => {
    if (state?.ok) toast.success(`Imported ${state.inserted} new, updated ${state.updated}`);
  }, [state]);
  return (
    <form
      action={action}
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => action(formData));
      }}
      className="space-y-3"
      noValidate
    >
      <div className="space-y-1.5">
        <Label htmlFor="file">CSV file from CMT</Label>
        <Input id="file" name="file" type="file" accept=".csv,text/csv"
          aria-describedby="file-hint file-error" aria-invalid={errors.file ? true : undefined} />
        <p id="file-hint" className="text-sm text-muted-foreground">
          Needs Paper ID and Title columns. Authors, Author emails and Track are read when present. Importing
          again updates papers that are already listed.
        </p>
        <p id="file-error" aria-live="polite" className="text-sm text-destructive">
          {errors.file?.join(" ")}
        </p>
      </div>
      <p role="alert" className="text-sm text-destructive">{errors.form?.join(" ")}</p>
      <Button type="submit" disabled={pending}>{pending ? "Importing…" : "Import papers"}</Button>
      {state?.ok && (
        <div role="status" className="text-sm">
          <p>Imported {state.inserted} new, updated {state.updated}.</p>
          {state.skipped.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-muted-foreground">
              {state.skipped.map((s) => (
                <li key={s.line}>Line {s.line} skipped: {s.reason}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </form>
  );
}
