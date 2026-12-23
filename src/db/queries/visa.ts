import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { registrations, visaRequests, type VisaRequest } from "@/db/schema";
import { activeEdition } from "@/lib/edition";

export type VisaListRow = VisaRequest & { regNo: string | null; fullName: string; email: string; country: string };

export async function listVisaRequests(): Promise<VisaListRow[]> {
  const rows = await db
    .select({
      visa: visaRequests,
      regNo: registrations.regNo,
      fullName: registrations.fullName,
      email: registrations.email,
      country: registrations.country,
    })
    .from(visaRequests)
    .innerJoin(registrations, eq(registrations.id, visaRequests.registrationId))
    .where(eq(registrations.edition, activeEdition()))
    .orderBy(desc(visaRequests.id));
  return rows.map(({ visa, ...r }) => ({ ...visa, ...r }));
}
