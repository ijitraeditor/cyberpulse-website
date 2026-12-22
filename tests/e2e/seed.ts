/** Resets and seeds the TEST database before the e2e build (see playwright.config.ts). */
import { pool } from "@/db";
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
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
