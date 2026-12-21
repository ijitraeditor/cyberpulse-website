import { eq } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/db";
import { settings, type Settings } from "@/db/schema";

export type { Settings };

/** Cached under cacheComponents; expired by revalidatePublic("settings"). */
export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheTag("settings");
  const [row] = await db.select().from(settings).where(eq(settings.id, 1));
  if (!row) throw new Error("Settings row missing; run npm run db:seed");
  return row;
}
