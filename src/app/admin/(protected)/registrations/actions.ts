"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { registrations } from "@/db/schema";
import { findRegistration } from "@/db/queries/registrations";
import { requireRole } from "@/lib/auth-guard";
import { guardForm } from "@/lib/form-guard";
import {
  cancelRegistration,
  markPaidOffline,
  recordManualRefund,
  type AdminResult,
} from "@/lib/registration/service";
import { fieldErrors } from "@/lib/validation";

export type EditFormState = AdminResult | null;

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const optional = (max: number) => z.preprocess(blank, z.string().trim().max(max).nullable());

/** Non-payment fields only: prices, status and PayPal ids are never editable here. */
const detailsSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the full name").max(160),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(255),
  affiliation: z.string().trim().min(2, "Enter the affiliation").max(255),
  jobTitle: optional(160),
  country: z.string().trim().min(2, "Enter the country").max(120),
  phone: optional(40),
  ieeeMemberNo: optional(40),
  studentInstitution: optional(255),
  studentId: optional(80),
  dietary: optional(500),
  accessibility: optional(500),
  needsVisa: z.boolean(),
  reviewNote: optional(500),
});

async function runUpdate(id: number, formData: FormData): Promise<AdminResult> {
  await requireRole("admin");
  if (!(await findRegistration(id))) return { ok: false, errors: { form: ["That registration no longer exists. Reload the page."] } };
  const text = (k: string) => String(formData.get(k) ?? "");
  const parsed = detailsSchema.safeParse({
    fullName: text("fullName"),
    email: text("email"),
    affiliation: text("affiliation"),
    jobTitle: text("jobTitle"),
    country: text("country"),
    phone: text("phone"),
    ieeeMemberNo: text("ieeeMemberNo"),
    studentInstitution: text("studentInstitution"),
    studentId: text("studentId"),
    dietary: text("dietary"),
    accessibility: text("accessibility"),
    needsVisa: formData.get("needsVisa") === "on",
    reviewNote: text("reviewNote"),
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  await db.update(registrations).set(parsed.data).where(eq(registrations.id, id));
  revalidatePath(`/admin/registrations/${id}`);
  return { ok: true };
}

export async function updateRegistrationDetails(id: number, _prev: EditFormState, formData: FormData): Promise<EditFormState> {
  return guardForm(() => runUpdate(id, formData));
}

export async function markPaidOfflineAction(id: number): Promise<AdminResult> {
  const res = await guardForm(() => markPaidOffline(id));
  revalidatePath(`/admin/registrations/${id}`);
  return res;
}

export async function cancelAction(id: number): Promise<AdminResult> {
  const res = await guardForm(() => cancelRegistration(id));
  revalidatePath(`/admin/registrations/${id}`);
  return res;
}

/** The field is the total refunded so far, in whole or decimal dollars. */
export async function manualRefundAction(id: number, _prev: EditFormState, formData: FormData): Promise<EditFormState> {
  const raw = String(formData.get("refund") ?? "").trim();
  const m = /^(\d{1,6})(?:\.(\d{1,2}))?$/.exec(raw);
  if (!m) return { ok: false, errors: { refund: ["Enter an amount in US dollars, for example 200 or 199.50"] } };
  const cents = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  const res = await guardForm(() => recordManualRefund(id, cents));
  revalidatePath(`/admin/registrations/${id}`);
  return res;
}
