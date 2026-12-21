import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

// One pool per process, reused across dev hot reloads.
const globalForDb = globalThis as unknown as { __dbPool?: mysql.Pool };

function createPool(): mysql.Pool {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  // All datetimes are stored in UTC.
  return mysql.createPool({ uri: url, timezone: "Z", connectionLimit: 10 });
}

export const pool = globalForDb.__dbPool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForDb.__dbPool = pool;

export const db = drizzle(pool, { schema, mode: "default" });
