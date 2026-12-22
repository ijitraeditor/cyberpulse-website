import { sql } from "drizzle-orm";
import { db } from "@/db";

const TABLES = [
  "users",
  "settings",
  "important_dates",
  "committee_members",
  "sponsor_tiers",
  "sponsors",
  "contact_messages",
  "site_photos",
  "keynotes",
];

export async function resetDb(): Promise<void> {
  await db.execute(sql.raw("SET FOREIGN_KEY_CHECKS = 0"));
  for (const t of TABLES) await db.execute(sql.raw(`TRUNCATE TABLE \`${t}\``));
  await db.execute(sql.raw("SET FOREIGN_KEY_CHECKS = 1"));
}
