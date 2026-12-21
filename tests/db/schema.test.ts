import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db, pool } from "@/db";
import { importantDates, settings, users } from "@/db/schema";
import { seed } from "@/db/seed";
import { resetDb } from "./helpers";

describe("schema + seed", () => {
  beforeAll(async () => {
    await resetDb();
    await seed();
  });
  afterAll(async () => {
    await pool.end();
  });

  it("creates the single settings row", async () => {
    const rows = await db.select().from(settings);
    expect(rows).toHaveLength(1);
    expect(rows[0].edition).toBe(2027);
    expect(rows[0].locationLine).toBe("Messiah University · Mechanicsburg, PA");
  });

  it("seeds 5 important dates", async () => {
    expect(await db.select().from(importantDates)).toHaveLength(5);
  });

  it("seeds one admin with a hashed password", async () => {
    const rows = await db.select().from(users);
    expect(rows).toHaveLength(1);
    expect(rows[0].role).toBe("admin");
    expect(rows[0].passwordHash).not.toBe(process.env.SEED_ADMIN_PASSWORD);
  });

  it("is idempotent", async () => {
    await seed();
    expect(await db.select().from(settings)).toHaveLength(1);
    expect(await db.select().from(importantDates)).toHaveLength(5);
    expect(await db.select().from(users)).toHaveLength(1);
  });
});
