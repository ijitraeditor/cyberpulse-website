"use server";

import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { requireRole } from "@/lib/auth-guard";
import { guardForm } from "@/lib/form-guard";
import { revalidatePublic } from "@/lib/revalidate";
import { nyWallToUtc } from "@/lib/time";
import { settingsSchema } from "@/lib/validation";

export type SettingsResult = { ok: true } | { ok: false; errors: Record<string, string[]> };

export async function updateSettings(input: unknown): Promise<SettingsResult> {
  await requireRole("admin");
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) {
    const errors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      (errors[key] ??= []).push(issue.message);
    }
    return { ok: false, errors };
  }
  const v = parsed.data;
  await db
    .update(settings)
    .set({
      conferenceStartsAt: v.conferenceStartsAt ? new Date(v.conferenceStartsAt) : null,
      conferenceEndsAt: v.conferenceEndsAt ? new Date(v.conferenceEndsAt) : null,
      locationLine: v.locationLine,
      submissionUrl: v.submissionUrl ?? null,
      contactEmail: v.contactEmail,
      ieeeStatusText: v.ieeeStatusText,
      payeeLegalName: v.payeeLegalName ?? null,
      payeeAddress: v.payeeAddress ?? null,
      payeeTaxIds: v.payeeTaxIds ?? null,
      bankTransferDetails: v.bankTransferDetails ?? null,
    })
    .where(eq(settings.id, 1));
  revalidatePublic("settings");
  return { ok: true };
}

export type SettingsFormState = SettingsResult | null;

/** useActionState adapter: datetime-local values are New York wall time. */
export async function saveSettings(
  _prev: SettingsFormState,
  formData: FormData,
): Promise<SettingsFormState> {
  const str = (k: string) => String(formData.get(k) ?? "");
  const toUtc = (k: string) => {
    const raw = str(k).trim();
    if (!raw) return null;
    const d = nyWallToUtc(raw);
    return d ? d.toISOString() : "invalid";
  };
  return guardForm(() =>
    updateSettings({
      conferenceStartsAt: toUtc("conferenceStartsAt"),
      conferenceEndsAt: toUtc("conferenceEndsAt"),
      locationLine: str("locationLine"),
      submissionUrl: str("submissionUrl"),
      contactEmail: str("contactEmail"),
      ieeeStatusText: str("ieeeStatusText"),
      payeeLegalName: str("payeeLegalName"),
      payeeAddress: str("payeeAddress"),
      payeeTaxIds: str("payeeTaxIds"),
      bankTransferDetails: str("bankTransferDetails"),
    }),
  );
}
