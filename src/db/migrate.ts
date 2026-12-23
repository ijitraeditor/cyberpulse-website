/**
 * Applies pending migrations with readable errors. drizzle-kit's spinner hides the
 * database's message on some build hosts (Hostinger), so production uses this instead.
 */
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const host = (() => {
    try {
      return new URL(url).host;
    } catch {
      throw new Error("DATABASE_URL is not a valid address (special characters in the password must be encoded)");
    }
  })();
  console.log(`Migrating database on ${host}…`);
  const connection = await mysql.createConnection({ uri: url, timezone: "Z" });
  try {
    await migrate(drizzle(connection), { migrationsFolder: "./src/db/migrations" });
    console.log("Migrations applied.");
  } finally {
    await connection.end();
  }
}

main().catch((error: unknown) => {
  const e = error as { message?: string; code?: string; sqlMessage?: string; cause?: { message?: string; code?: string; sqlMessage?: string } };
  console.error("Migration failed:", e.sqlMessage ?? e.cause?.sqlMessage ?? e.message ?? error);
  if (e.code ?? e.cause?.code) console.error("Code:", e.code ?? e.cause?.code);
  if (e.cause?.message && e.cause.message !== e.message) console.error("Cause:", e.cause.message);
  process.exit(1);
});
