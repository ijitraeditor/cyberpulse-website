"use client";

import { startTransition, useActionState, useEffect, useId, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createUserAction, type UserFormState } from "./actions";

export function UserForm() {
  const [state, action, pending] = useActionState<UserFormState, FormData>(createUserAction, null);
  const errors = state && !state.ok ? state.errors : {};
  const formRef = useRef<HTMLFormElement>(null);
  const id = useId();

  useEffect(() => {
    if (!state?.ok) return;
    toast.success("User added");
    formRef.current?.reset();
  }, [state]);

  const field = (name: string, hint?: string) => ({
    id: `${id}-${name}`,
    name,
    required: true,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby":
      [hint, errors[name] ? `${id}-${name}-error` : null].filter(Boolean).join(" ") || undefined,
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
        <Label htmlFor={`${id}-name`}>Name</Label>
        <Input {...field("name")} maxLength={120} autoComplete="off" />
        {error("name")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-email`}>Email</Label>
        <Input {...field("email")} type="email" maxLength={255} autoComplete="off" />
        {error("email")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-role`}>Role</Label>
        <select
          {...field("role")}
          defaultValue="editor"
          className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <option value="editor">Editor (content only)</option>
          <option value="admin">Admin (everything)</option>
        </select>
        {error("role")}
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-password`}>Password</Label>
        <Input {...field("password", `${id}-password-hint`)} type="password" autoComplete="new-password" />
        <p id={`${id}-password-hint`} className="text-sm text-muted-foreground">
          At least 12 characters.
        </p>
        {error("password")}
      </div>
      {error("form")}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Add user"}
      </Button>
    </form>
  );
}
