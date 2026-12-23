"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  acceptsPapers,
  CATEGORIES,
  CATEGORY_LABELS,
  formatUsd,
  getPrice,
  MAX_EXTRA_PAGES,
  type Category,
  type Mode,
  type PricingConfig,
} from "@/lib/pricing";
import { lookupPaper, registerByBankTransfer } from "./actions";
import { PayPalCheckout } from "./PayPalCheckout";

type PaperRow = { key: number; paperId: string; extraPages: number; title?: string; error?: string };
export type FormFail = { ok?: false; errors?: Record<string, string[]>; message?: string };

const TEXT_FIELDS = [
  { name: "fullName", label: "Full name", autoComplete: "name", type: "text" },
  { name: "email", label: "Email", autoComplete: "email", type: "email" },
  { name: "affiliation", label: "Affiliation / organization", autoComplete: "organization", type: "text" },
  { name: "jobTitle", label: "Job title (optional)", autoComplete: "organization-title", type: "text" },
  { name: "country", label: "Country", autoComplete: "country-name", type: "text" },
  { name: "phone", label: "Phone (optional)", autoComplete: "tel", type: "tel" },
] as const;

export function RegistrationForm({
  config,
  now,
  paypalClientId,
}: {
  config: PricingConfig;
  now: Date;
  paypalClientId: string | null;
}) {
  const id = useId();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const nextKey = useRef(0);
  const [category, setCategory] = useState<Category | null>(null);
  const [mode, setMode] = useState<Mode | null>(config.inPersonClosed ? "virtual" : null);
  const [papers, setPapers] = useState<PaperRow[]>([]);
  const [fail, setFail] = useState<FormFail | null>(null);
  const [pending, startTransition] = useTransition();

  const errors = fail?.errors ?? {};
  const showPapers = category !== null && acceptsPapers(category);
  const inPerson = mode === "in_person";
  const ieee = category === "academic_ieee" || category === "industry_ieee";
  const usedPapers = showPapers ? papers : [];
  const price =
    category && mode ? getPrice({ category, mode, now, papers: usedPapers.map((p) => ({ extraPages: p.extraPages })) }, config) : null;

  const fieldProps = (name: string) => ({
    id: `${id}-${name}`,
    name,
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": `${id}-${name}-error`,
  });
  const error = (name: string) => (
    <p id={`${id}-${name}-error`} aria-live="polite" className="text-sm text-destructive">
      {errors[name]?.join(" ")}
    </p>
  );

  function updatePaper(key: number, patch: Partial<PaperRow>) {
    setPapers((rows) => rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  async function checkPaper(key: number, paperId: string) {
    if (!paperId.trim()) return updatePaper(key, { title: undefined, error: undefined });
    const res = await lookupPaper(paperId);
    updatePaper(key, res.ok ? { title: res.title, error: undefined } : { title: undefined, error: res.message });
  }

  /** What the server receives. It never includes a price. */
  function payload(): Record<string, unknown> {
    const data = new FormData(formRef.current!);
    const text = (k: string) => String(data.get(k) ?? "");
    return {
      fullName: text("fullName"),
      email: text("email"),
      affiliation: text("affiliation"),
      jobTitle: text("jobTitle"),
      country: text("country"),
      phone: text("phone"),
      category: category ?? "",
      mode: mode ?? "",
      ieeeMemberNo: text("ieeeMemberNo"),
      studentInstitution: text("studentInstitution"),
      studentId: text("studentId"),
      papers: usedPapers.map((p) => ({ paperId: p.paperId, extraPages: p.extraPages })),
      dietary: text("dietary"),
      accessibility: text("accessibility"),
      needsVisa: data.get("needsVisa") === "on",
      consent: data.get("consent") === "on",
      company_website: text("company_website"),
    };
  }

  function showFail(f: FormFail) {
    setFail(f);
    // Move to the first problem so keyboard and screen-reader users hear it.
    requestAnimationFrame(() => {
      const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      (first ?? document.getElementById(`${id}-form-error`))?.focus();
    });
  }

  function done(regNo: string, token: string) {
    router.push(`/registration/confirmation?reg=${encodeURIComponent(regNo)}&t=${encodeURIComponent(token)}`);
  }

  function payByBank() {
    setFail(null);
    startTransition(async () => {
      const res = await registerByBankTransfer(payload());
      if (res.ok) done(res.regNo, res.token);
      else showFail(res);
    });
  }

  const radio = "size-4 accent-navy";
  return (
    <form ref={formRef} onSubmit={(e) => e.preventDefault()} noValidate className="space-y-8">
      <fieldset className="space-y-4">
        <legend className="font-heading text-xl font-semibold text-navy">Your details</legend>
        {TEXT_FIELDS.map((f) => (
          <div key={f.name} className="space-y-1.5">
            <Label htmlFor={`${id}-${f.name}`}>{f.label}</Label>
            <Input {...fieldProps(f.name)} type={f.type} autoComplete={f.autoComplete} maxLength={255} />
            {error(f.name)}
          </div>
        ))}
      </fieldset>

      <fieldset className="space-y-2" aria-describedby={`${id}-category-error`}
        aria-invalid={errors.category ? true : undefined}>
        <legend className="font-heading text-xl font-semibold text-navy">Registration category</legend>
        {CATEGORIES.map((c) => (
          <label key={c} className="flex items-center gap-2">
            <input type="radio" name="category" value={c} checked={category === c} onChange={() => setCategory(c)}
              className={radio} />
            {CATEGORY_LABELS[c]}
          </label>
        ))}
        {error("category")}
      </fieldset>

      {ieee && (
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-ieeeMemberNo`}>IEEE member number</Label>
          <Input {...fieldProps("ieeeMemberNo")} inputMode="numeric" maxLength={40} />
          {error("ieeeMemberNo")}
        </div>
      )}
      {category === "student" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-studentInstitution`}>Institution</Label>
            <Input {...fieldProps("studentInstitution")} maxLength={255} />
            {error("studentInstitution")}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-studentId`}>Student ID</Label>
            <Input {...fieldProps("studentId")} maxLength={80} />
            {error("studentId")}
          </div>
        </div>
      )}

      <fieldset className="space-y-2">
        <legend className="font-heading text-xl font-semibold text-navy">Attendance</legend>
        <label className="flex items-center gap-2">
          <input type="radio" name="mode" value="in_person" checked={mode === "in_person"} disabled={config.inPersonClosed}
            onChange={() => setMode("in_person")} className={radio} aria-describedby={config.inPersonClosed ? `${id}-full` : undefined} />
          In person (Mechanicsburg, PA)
        </label>
        {config.inPersonClosed && <p id={`${id}-full`} className="pl-6 text-sm text-muted-foreground">In-person places are full</p>}
        <label className="flex items-center gap-2">
          <input type="radio" name="mode" value="virtual" checked={mode === "virtual"} onChange={() => setMode("virtual")} className={radio} />
          Virtual
        </label>
        {error("mode")}
      </fieldset>

      {showPapers && (
        <fieldset className="space-y-3">
          <legend className="font-heading text-xl font-semibold text-navy">Papers</legend>
          <p className="text-sm text-muted-foreground">
            Presenting? Add each accepted paper ID from CMT. The first paper is included; each extra paper adds{" "}
            {formatUsd(config.extraPaperFeeCents)}. Papers longer than 6 pages add {formatUsd(config.extraPageFeeCents)} per
            page. {mode === "virtual" ? "You will present remotely." : ""}
          </p>
          {papers.map((p, i) => (
            <div key={p.key} className="rounded-lg border bg-white p-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1">
                  <Label htmlFor={`${id}-paper-${p.key}`}>Paper ID {i + 1}</Label>
                  <Input id={`${id}-paper-${p.key}`} value={p.paperId} maxLength={40} className="w-36"
                    aria-invalid={p.error || errors[`papers.${i}`] ? true : undefined}
                    aria-describedby={`${id}-paper-${p.key}-note`}
                    onChange={(e) => updatePaper(p.key, { paperId: e.target.value, title: undefined, error: undefined })}
                    onBlur={(e) => checkPaper(p.key, e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor={`${id}-pages-${p.key}`}>Extra pages {i + 1}</Label>
                  <select id={`${id}-pages-${p.key}`} value={p.extraPages}
                    onChange={(e) => updatePaper(p.key, { extraPages: Number(e.target.value) })}
                    className="h-9 rounded-md border bg-white px-2">
                    {Array.from({ length: MAX_EXTRA_PAGES + 1 }, (_, n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
                <Button type="button" variant="outline" onClick={() => setPapers((rows) => rows.filter((r) => r.key !== p.key))}>
                  Remove<span className="sr-only"> paper {i + 1}</span>
                </Button>
              </div>
              <p id={`${id}-paper-${p.key}-note`} aria-live="polite" className="mt-2 text-sm">
                {p.title && <span className="text-navy">{p.title}</span>}
                <span className="text-destructive">{p.error ?? errors[`papers.${i}`]?.join(" ")}</span>
              </p>
            </div>
          ))}
          {papers.length < 10 && (
            <Button type="button" variant="outline"
              onClick={() => setPapers((rows) => [...rows, { key: nextKey.current++, paperId: "", extraPages: 0 }])}>
              Add a paper
            </Button>
          )}
          {error("papers")}
        </fieldset>
      )}

      {inPerson && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-dietary`}>Dietary needs (optional)</Label>
            <Input {...fieldProps("dietary")} maxLength={500} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-accessibility`}>Accessibility needs (optional)</Label>
            <Input {...fieldProps("accessibility")} maxLength={500} />
          </div>
        </div>
      )}

      <div className="space-y-3">
        <label className="flex items-start gap-2">
          <input type="checkbox" name="needsVisa" className="mt-1 size-4" />
          I will need a visa invitation letter
        </label>
        <label className="flex items-start gap-2">
          <input type="checkbox" name="consent" className="mt-1 size-4" aria-invalid={errors.consent ? true : undefined}
            aria-describedby={`${id}-consent-error`} />
          <span>
            I accept the <Link href="/privacy" className="underline underline-offset-4">privacy policy</Link> and{" "}
            <Link href="/terms" className="underline underline-offset-4">terms</Link>
          </span>
        </label>
        {error("consent")}
      </div>

      <div aria-hidden="true" className="hidden">
        <label>
          Company website
          <input type="text" name="company_website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <dl role="status" aria-label="Price summary" aria-live="polite" className="space-y-1 rounded-xl border bg-paper p-4">
        {price ? (
          <>
            <div className="flex justify-between"><dt>Registration</dt><dd className="tabular-nums">{formatUsd(price.baseCents)}</dd></div>
            {price.discountCents > 0 && (
              <div className="flex justify-between"><dt>Virtual discount</dt><dd className="tabular-nums">-{formatUsd(price.discountCents)}</dd></div>
            )}
            {price.extraPapersCents > 0 && (
              <div className="flex justify-between"><dt>Extra papers</dt><dd className="tabular-nums">{formatUsd(price.extraPapersCents)}</dd></div>
            )}
            {price.extraPagesCents > 0 && (
              <div className="flex justify-between"><dt>Extra pages</dt><dd className="tabular-nums">{formatUsd(price.extraPagesCents)}</dd></div>
            )}
            <div className="flex justify-between border-t pt-2 font-semibold text-navy"><dt>Total</dt><dd className="tabular-nums">{formatUsd(price.totalCents)}</dd></div>
          </>
        ) : (
          <div><dt className="text-muted-foreground">Choose a category and attendance to see your total.</dt></div>
        )}
      </dl>

      <p id={`${id}-form-error`} tabIndex={-1} role="alert" className="text-sm text-destructive">
        {fail?.message ?? (Object.keys(errors).length ? "Please fix the highlighted fields." : "")}
      </p>

      <div className="space-y-4">
        {paypalClientId ? (
          <PayPalCheckout clientId={paypalClientId} getPayload={payload} onFail={showFail} onDone={done}
            onStart={() => setFail(null)} />
        ) : (
          <p className="text-sm text-muted-foreground">Online payment is not available yet.</p>
        )}
        <Button type="button" variant="outline" disabled={pending} onClick={payByBank}
          className="h-auto min-h-9 max-w-full whitespace-normal py-2 text-left">
          {pending ? "Saving…" : "Paying from India? Register and pay by bank transfer"}
        </Button>
      </div>
    </form>
  );
}
