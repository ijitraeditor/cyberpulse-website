/** Resets and seeds the TEST database before the e2e build (see playwright.config.ts). */
import { db, pool } from "@/db";
import { registrationConfig } from "@/db/schema";
import { seed } from "@/db/seed";
import { assertTestDatabase } from "../db/guard";
import { resetDb } from "../db/helpers";

async function main() {
  // This truncates every table, so refuse to run against anything but the test database.
  if (!process.env.TEST_DATABASE_URL || process.env.DATABASE_URL !== process.env.TEST_DATABASE_URL) {
    throw new Error("e2e seed must run with DATABASE_URL=$TEST_DATABASE_URL");
  }
  assertTestDatabase(process.env.TEST_DATABASE_URL);
  await resetDb();
  await seed(); // settings row with a null start date
  // Registration opens in April 2027; open it now so the form can be tested.
  await db.update(registrationConfig).set({ opensAt: new Date("2026-01-01T00:00:00Z") });
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
