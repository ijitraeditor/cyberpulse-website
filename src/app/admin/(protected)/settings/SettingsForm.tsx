"use client";

import { startTransition, useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveSettings, type SettingsFormState } from "./actions";

export type SettingsDefaults = {
  conferenceStartsAt: string;
  conferenceEndsAt: string;
  locationLine: string;
  submissionUrl: string;
  contactEmail: string;
  ieeeStatusText: string;
};

function Field(props: {
  name: keyof SettingsDefaults;
  label: string;
  hint?: string;
  type?: string;
  defaultValue: string;
  errors?: string[];
}) {
  const { name, label, hint, type = "text", defaultValue, errors } = props;
  const hintId = `${name}-hint`;
  const errId = `${name}-error`;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        aria-invalid={errors ? true : undefined}
        aria-describedby={[hint ? hintId : null, errors ? errId : null].filter(Boolean).join(" ") || undefined}
      />
      {hint && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      <p id={errId} aria-live="polite" className="text-sm text-destructive">
        {errors?.join(" ")}
      </p>
    </div>
  );
}

export function SettingsForm({ defaults }: { defaults: SettingsDefaults }) {
  const [state, action, pending] = useActionState<SettingsFormState, FormData>(saveSettings, null);
  const errors = state && !state.ok ? state.errors : {};
  useEffect(() => {
    if (state?.ok) toast.success("Settings saved");
  }, [state]);

  return (
    <form
      action={action}
      // React 19 resets uncontrolled fields after a form action, even a failed one.
      // Dispatching from onSubmit keeps the input; `action` still covers pre-hydration submits.
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => action(formData));
      }}
      className="max-w-xl space-y-5"
      noValidate
    >
      <Field name="conferenceStartsAt" label="Conference start (New York time)" type="datetime-local"
        defaultValue={defaults.conferenceStartsAt} errors={errors.conferenceStartsAt}
        hint="Leave blank to show dates as TBA." />
      <Field name="conferenceEndsAt" label="Conference end (New York time)" type="datetime-local"
        defaultValue={defaults.conferenceEndsAt} errors={errors.conferenceEndsAt} />
      <Field name="locationLine" label="Location" defaultValue={defaults.locationLine} errors={errors.locationLine} />
      <Field name="submissionUrl" label="Submission URL" type="url" defaultValue={defaults.submissionUrl}
        errors={errors.submissionUrl} hint="Optional. Must start with https://" />
      <Field name="contactEmail" label="Contact email" type="email" defaultValue={defaults.contactEmail}
        errors={errors.contactEmail} />
      <Field name="ieeeStatusText" label="IEEE status text" defaultValue={defaults.ieeeStatusText}
        errors={errors.ieeeStatusText} />
      <p role="alert" className="text-sm text-destructive">
        {errors.form?.join(" ")}
      </p>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save settings"}
        </Button>
        <p role="status" aria-live="polite" className="text-sm text-navy">
          {state?.ok ? "Settings saved." : ""}
        </p>
      </div>
    </form>
  );
}
