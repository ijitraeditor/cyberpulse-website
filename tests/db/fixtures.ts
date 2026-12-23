import { eq } from "drizzle-orm";
import { db } from "@/db";
import { papers, registrationPapers, registrations, type Registration } from "@/db/schema";

let counter = 0;

/** A registration row with sensible defaults; regNo follows the CP27-0001 format. */
export async function insertRegistration(over: Partial<typeof registrations.$inferInsert> = {}): Promise<Registration> {
  counter += 1;
  const [res] = await db.insert(registrations).values({
    edition: 2027,
    paymentMethod: "paypal",
    category: "academic",
    mode: "in_person",
    fullName: `Person ${counter}`,
    email: `person${counter}@example.test`,
    affiliation: "Uni",
    country: "USA",
    baseCents: 75000,
    discountCents: 0,
    extraPapersCents: 0,
    extraPagesCents: 0,
    amountCents: 75000,
    accessTokenHash: "0".repeat(64),
    ...over,
  });
  const id = Number(res.insertId);
  if (!over.regNo) {
    await db.update(registrations).set({ regNo: `CP27-${String(id).padStart(4, "0")}` }).where(eq(registrations.id, id));
  }
  const [row] = await db.select().from(registrations).where(eq(registrations.id, id));
  return row;
}

export async function insertPaper(paperId: string, title = `Paper ${paperId}`): Promise<number> {
  const [res] = await db.insert(papers).values({ edition: 2027, paperId, title, authors: "A", authorEmails: "a@x.test" });
  return Number(res.insertId);
}

export async function linkPaper(registrationId: number, paperRowId: number, extraPages = 0): Promise<void> {
  await db.insert(registrationPapers).values({ registrationId, paperRowId, extraPages });
}
