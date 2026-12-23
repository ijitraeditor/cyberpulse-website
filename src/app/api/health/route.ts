import { connection, NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";

/** Names the login system's startup error, if any (never a value). */
async function authStatus(): Promise<string> {
  try {
    await auth();
    return "ok";
  } catch (error) {
    const e = error as { type?: string; name?: string; constructor?: { name?: string } };
    return e.type ?? e.constructor?.name ?? e.name ?? "error";
  }
}

export async function GET() {
  // Opt out of prerendering/caching (cacheComponents): always hit the DB per request.
  await connection();
  const [dbOk, authState] = await Promise.all([
    db.execute(sql`select 1`).then(() => true, () => false),
    authStatus(),
  ]);
  const authSecret = Boolean(process.env.AUTH_SECRET);
  return NextResponse.json(
    { ok: dbOk, db: dbOk, auth: authState, authSecret },
    { status: dbOk ? 200 : 503 },
  );
}
