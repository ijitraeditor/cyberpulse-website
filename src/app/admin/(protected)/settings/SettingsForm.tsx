"use client";

import { startTransition, useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { saveSettings, type SettingsFormState } from "./actions";

export type SettingsDefaults = {
  conferenceStartsAt: string;
  conferenceEndsAt: string;
  locationLine: string;
  submissionUrl: string;
  contactEmail: string;
  ieeeStatusText: string;
  payeeLegalName: string;
  payeeAddress: string;
  payeeTaxIds: string;
  bankTransferDetails: string;
};

function Area(props: { name: keyof SettingsDefaults; label: string; hint?: string; defaultValue: string; errors?: string[] }) {
  const { name, label, hint, defaultValue, errors } = props;
  const hintId = `${name}-hint`;
  const errId = `${name}-error`;
  return (
    <div className="space-y-1.5">
      <Label htmlFor={name}>{label}</Label>
      <Textarea
        id={name}
        name={name}
        rows={4}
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
      <h2 className="pt-4 font-heading text-lg font-semibold text-navy">Receipts and bank transfer</h2>
      <Field name="payeeLegalName" label="Payee legal name" defaultValue={defaults.payeeLegalName}
        errors={errors.payeeLegalName} hint="Shown on receipts. Blank shows Futuregen Research Foundation." />
      <Area name="payeeAddress" label="Payee address" defaultValue={defaults.payeeAddress} errors={errors.payeeAddress} />
      <Field name="payeeTaxIds" label="Registration and tax IDs" defaultValue={defaults.payeeTaxIds}
        errors={errors.payeeTaxIds} hint="For example PAN, 12A or 80G numbers, as they should appear on receipts." />
      <Area name="bankTransferDetails" label="Bank transfer details (for payers in India)"
        defaultValue={defaults.bankTransferDetails} errors={errors.bankTransferDetails}
        hint="Account name, number, IFSC and UPI ID. Shown only to people who choose bank transfer." />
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
