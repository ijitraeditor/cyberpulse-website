import { eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import { settings, type Settings } from "@/db/schema";

export type { Settings };

/** Shown on public pages when the database is migrated but not yet seeded. */
const FALLBACK: Settings = {
  id: 1,
  edition: 2027,
  conferenceStartsAt: null,
  conferenceEndsAt: null,
  locationLine: "Messiah University · Mechanicsburg, PA",
  submissionUrl: null,
  contactEmail: "",
  ieeeStatusText: "IEEE technical co-sponsorship requested",
  payeeLegalName: null,
  payeeAddress: null,
  payeeTaxIds: null,
  bankTransferDetails: null,
  updatedAt: new Date(0),
};

async function readRow(): Promise<Settings | undefined> {
  const [row] = await db.select().from(settings).where(eq(settings.id, 1));
  return row;
}

/** Public read. Cached under cacheComponents; expired by revalidatePublic("settings"). */
export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheTag("settings");
  const row = await readRow();
  if (row) return row;
  // Seeding does not expire the tag, so keep the fallback short-lived.
  cacheLife("minutes");
  return FALLBACK;
}

/** Uncached admin read: a missing row must surface, since updates would be no-ops. */
export async function getSettingsStrict(): Promise<Settings> {
  const row = await readRow();
  if (!row) throw new Error("Settings row missing; run npm run db:seed");
  return row;
}
