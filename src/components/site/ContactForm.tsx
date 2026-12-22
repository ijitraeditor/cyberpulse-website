"use client";

import { startTransition, useActionState, useEffect, useId, useRef } from "react";
import { contactAction, type ContactFormState } from "@/app/(public)/contact/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const FIELDS = [
  { name: "name", label: "Name", type: "text", max: 120, autoComplete: "name" },
  { name: "email", label: "Email", type: "email", max: 255, autoComplete: "email" },
  { name: "subject", label: "Subject", type: "text", max: 200, autoComplete: "off" },
] as const;

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactFormState, FormData>(contactAction, null);
  const errors = (state && !state.ok && state.errors) || {};
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();

  useEffect(() => {
    if (state?.ok) formRef.current?.reset();
  }, [state]);

  const field = (name: string) => ({
    id: `${id}-${name}`,
    name,
    required: true,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] ? `${id}-${name}-error` : undefined,
  });
  // Always rendered, so screen readers are listening before an error appears.
  const error = (name: string) => (
    <p id={`${id}-${name}-error`} aria-live="polite" className="text-sm text-destructive">
      {errors[name]?.join(" ")}
    </p>
  );

  return (
    <form
      id="contact-form"
      ref={formRef}
      action={action}
      // React 19 resets uncontrolled fields after a form action, even a failed one.
      onSubmit={(e) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        startTransition(() => action(formData));
      }}
      className="scroll-mt-24 space-y-4"
      noValidate
    >
      {FIELDS.map((f) => (
        <div key={f.name} className="space-y-1.5">
          <Label htmlFor={`${id}-${f.name}`}>{f.label}</Label>
          <Input {...field(f.name)} type={f.type} maxLength={f.max} autoComplete={f.autoComplete} />
          {error(f.name)}
        </div>
      ))}
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-message`}>Message</Label>
        <Textarea {...field("message")} rows={6} maxLength={5000} />
        {error("message")}
      </div>
      {/* Honeypot: off screen, out of the tab order and the accessibility tree. */}
      <div aria-hidden="true" className="absolute -left-[9999px] size-px overflow-hidden">
        <label htmlFor={`${id}-company_website`}>Company website</label>
        <input id={`${id}-company_website`} name="company_website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div aria-live="polite">
        {state?.ok && <p className="text-sm font-semibold text-navy">Thank you. Your message has been sent.</p>}
        {state && !state.ok && state.message && <p className="text-sm text-destructive">{state.message}</p>}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
