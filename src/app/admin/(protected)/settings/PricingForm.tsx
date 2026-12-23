"use client";

import { startTransition, useActionState, useEffect } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CATEGORIES, CATEGORY_LABELS, type Category } from "@/lib/pricing";
import { savePricing, type PricingFormState } from "./pricing-actions";

export type PricingDefaults = {
  prices: Record<Category, { early: number; regular: number }>;
  virtualDiscount: number;
  extraPaperFee: number;
  extraPageFee: number;
  opensAt: string;
  earlyBirdEndsAt: string;
  closesAt: string;
  inPersonClosed: boolean;
  registrationClosed: boolean;
};

function ErrorText({ id, errors }: { id: string; errors?: string[] }) {
  return (
    <p id={id} aria-live="polite" className="text-sm text-destructive">
      {errors?.join(" ")}
    </p>
  );
}

function Money(props: { name: string; label: string; defaultValue: number; errors?: string[]; srLabel?: boolean }) {
  const { name, label, defaultValue, errors, srLabel } = props;
  const errId = `${name}-error`;
  return (
    <div className="space-y-1">
      <Label htmlFor={name} className={srLabel ? "sr-only" : undefined}>
        {label}
      </Label>
      <Input
        id={name}
        name={name}
        type="number"
        min={0}
        step={1}
        inputMode="numeric"
        defaultValue={defaultValue}
        aria-invalid={errors ? true : undefined}
        aria-describedby={errors ? errId : undefined}
        className="w-28"
      />
      <ErrorText id={errId} errors={errors} />
    </div>
  );
}

function When(props: { name: string; label: string; defaultValue: string; errors?: string[] }) {
  const errId = `${props.name}-error`;
  return (
    <div className="space-y-1">
      <Label htmlFor={props.name}>{props.label}</Label>
      <Input
        id={props.name}
        name={props.name}
        type="datetime-local"
        defaultValue={props.defaultValue}
        aria-invalid={props.errors ? true : undefined}
        aria-describedby={props.errors ? errId : undefined}
      />
      <ErrorText id={errId} errors={props.errors} />
    </div>
  );
}

/** Admin → Settings → Registration fees. Amounts are whole US dollars, in person. */
export function PricingForm({ defaults }: { defaults: PricingDefaults }) {
  const [state, action, pending] = useActionState<PricingFormState, FormData>(savePricing, null);
  const errors = state && !state.ok ? state.errors : {};
  useEffect(() => {
    if (state?.ok) toast.success("Fees saved");
  }, [state]);

  return (
    <form
      action={action}
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => action(formData));
      }}
      className="max-w-3xl space-y-6"
      noValidate
    >
      <table className="w-full text-sm">
        <caption className="mb-2 text-left text-muted-foreground">
          In-person prices in US dollars. Virtual attendance is the in-person price minus the virtual discount.
        </caption>
        <thead>
          <tr className="text-left">
            <th scope="col" className="py-2 pr-4">Category</th>
            <th scope="col" className="py-2 pr-4">Early Bird (USD)</th>
            <th scope="col" className="py-2">Regular (USD)</th>
          </tr>
        </thead>
        <tbody>
          {CATEGORIES.map((c) => (
            <tr key={c} className="border-t align-top">
              <th scope="row" className="py-2 pr-4 text-left font-medium">{CATEGORY_LABELS[c]}</th>
              <td className="py-2 pr-4">
                <Money name={`price.${c}.early`} label={`${CATEGORY_LABELS[c]}: Early Bird`} srLabel
                  defaultValue={defaults.prices[c].early} errors={errors[`price.${c}.early`]} />
              </td>
              <td className="py-2">
                <Money name={`price.${c}.regular`} label={`${CATEGORY_LABELS[c]}: Regular`} srLabel
                  defaultValue={defaults.prices[c].regular} errors={errors[`price.${c}.regular`]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="grid gap-4 sm:grid-cols-3">
        <Money name="virtualDiscount" label="Virtual discount (USD)" defaultValue={defaults.virtualDiscount}
          errors={errors.virtualDiscount} />
        <Money name="extraPaperFee" label="Extra paper fee (USD)" defaultValue={defaults.extraPaperFee}
          errors={errors.extraPaperFee} />
        <Money name="extraPageFee" label="Extra page fee (USD, per page)" defaultValue={defaults.extraPageFee}
          errors={errors.extraPageFee} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <When name="opensAt" label="Registration opens (US Eastern time)" defaultValue={defaults.opensAt}
          errors={errors.opensAt} />
        <When name="earlyBirdEndsAt" label="Early Bird ends (US Eastern time)" defaultValue={defaults.earlyBirdEndsAt}
          errors={errors.earlyBirdEndsAt} />
        <When name="closesAt" label="Registration closes (US Eastern time)" defaultValue={defaults.closesAt}
          errors={errors.closesAt} />
      </div>

      <fieldset className="space-y-2">
        <legend className="font-medium">Close registration early</legend>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="inPersonClosed" defaultChecked={defaults.inPersonClosed} className="size-4" />
          Close in-person registration
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="registrationClosed" defaultChecked={defaults.registrationClosed} className="size-4" />
          Close all registration
        </label>
      </fieldset>

      <p role="alert" className="text-sm text-destructive">
        {errors.form?.join(" ")}
      </p>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save fees"}
        </Button>
        <p role="status" aria-live="polite" className="text-sm text-navy">
          {state?.ok ? "Fees saved." : ""}
        </p>
      </div>
    </form>
  );
}
