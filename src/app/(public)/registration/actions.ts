"use server";

import { headers } from "next/headers";
import { findPapersByIds, coveringRegistration } from "@/db/queries/papers";
import { getSettingsStrict } from "@/db/queries/settings";
import { clientIp } from "@/lib/client-ip";
import { activeEdition } from "@/lib/edition";
import { sendMail } from "@/lib/email";
import { formatUsd } from "@/lib/pricing";
import { rateLimit } from "@/lib/rate-limit";
import { HONEYPOT, registrationAllowed, TOO_MANY } from "@/lib/registration/guard";
import { renderBankInstructions } from "@/lib/registration/receipt";
import { confirmationLink, createRegistration, papersFor, type Fail } from "@/lib/registration/service";

/** Public: tells the form the title of an accepted paper. */
export async function lookupPaper(paperId: string): Promise<{ ok: true; title: string } | { ok: false; message: string }> {
  if (!rateLimit(`paper:${clientIp(await headers())}`, 30, 10 * 60 * 1000).allowed) {
    return { ok: false, message: TOO_MANY };
  }
  const id = typeof paperId === "string" ? paperId.trim().slice(0, 40) : "";
  if (!id) return { ok: false, message: "Enter the paper ID" };
  const [paper] = await findPapersByIds(activeEdition(), [id]);
  if (!paper) return { ok: false, message: `Paper ${id} is not on the accepted list` };
  const covered = await coveringRegistration(paper.id);
  if (covered) return { ok: false, message: `Paper ${paper.paperId} is already covered by registration ${covered}` };
  return { ok: true, title: paper.title };
}

/** Public: saves a pending registration to be paid by bank transfer (payers in India). */
export async function registerByBankTransfer(
  input: Record<string, unknown>,
): Promise<{ ok: true; regNo: string; token: string } | Fail> {
  if (!input || typeof input !== "object") return { ok: false, message: HONEYPOT };
  if (typeof input.company_website === "string" && input.company_website !== "") return { ok: false, message: HONEYPOT };
  if (!registrationAllowed(await headers())) return { ok: false, message: TOO_MANY };

  const created = await createRegistration(input, "bank_transfer");
  if (!created.ok) return created;
  const reg = created.registration;
  try {
    const [settings, linked] = await Promise.all([getSettingsStrict(), papersFor(reg.id)]);
    await sendMail({ to: reg.email, ...renderBankInstructions(reg, linked, settings, confirmationLink(reg)) });
    const organizer = process.env.ORGANIZER_NOTIFY_EMAIL;
    if (organizer) {
      await sendMail({
        to: organizer,
        subject: `New bank-transfer registration ${reg.regNo} (unpaid)`,
        text: `${reg.fullName} <${reg.email}>, ${reg.affiliation}, ${reg.country}\nAmount due: ${formatUsd(reg.amountCents)}\nMark it paid in Admin → Registrations when the transfer arrives.`,
      });
    }
  } catch (error) {
    console.error("Could not send bank-transfer emails", reg.regNo, error);
  }
  return { ok: true, regNo: reg.regNo!, token: created.token };
}
