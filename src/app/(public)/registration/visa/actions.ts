"use server";

import { sendMail } from "@/lib/email";
import { db } from "@/db";
import { visaRequests } from "@/db/schema";
import { getRegistrationForToken } from "@/lib/registration/service";
import { fieldErrors, visaRequestSchema } from "@/lib/validation";

export type VisaResult = { ok: true } | { ok: false; errors: Record<string, string[]> };
export type VisaFormState = VisaResult | null;

const PAID = new Set(["paid", "paid_offline", "partially_refunded"]);
const formFail = (message: string): VisaResult => ({ ok: false, errors: { form: [message] } });

/** Public, but only with the registration's own link token. */
export async function submitVisaRequest(
  regNo: string,
  token: string,
  _prev: VisaFormState,
  formData: FormData,
): Promise<VisaFormState> {
  const reg = await getRegistrationForToken(regNo, token);
  if (!reg) return formFail("This link is not valid. Use the link from your registration email.");
  if (!PAID.has(reg.status)) return formFail("Visa letters are available after payment");
  if (!reg.needsVisa) return formFail("This registration did not ask for a visa letter. Contact us to add one.");

  const text = (k: string) => String(formData.get(k) ?? "");
  const parsed = visaRequestSchema.safeParse({
    passportName: text("passportName"),
    nationality: text("nationality"),
    passportNumber: text("passportNumber"),
    dateOfBirth: text("dateOfBirth"),
    paperRef: text("paperRef"),
    embassy: text("embassy"),
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  await db
    .insert(visaRequests)
    .values({ registrationId: reg.id, ...parsed.data, createdAt: new Date() })
    .onDuplicateKeyUpdate({ set: { ...parsed.data, status: "requested" } });

  const organizer = process.env.ORGANIZER_NOTIFY_EMAIL;
  if (organizer) {
    await sendMail({
      to: organizer,
      subject: `Visa letter request ${reg.regNo}`,
      text: `${reg.fullName} (${reg.regNo}) asked for a visa invitation letter. See Admin → Visa letters.`,
    });
  }
  return { ok: true };
}
