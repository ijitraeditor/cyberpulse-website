import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db, pool } from "@/db";
import { eq } from "drizzle-orm";
import { committeeMembers, importantDates, settings, users } from "@/db/schema";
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

  it("seeds the chairs and 10 program committee placeholders", async () => {
    const rows = await db.select().from(committeeMembers).orderBy(committeeMembers.sortOrder);
    expect(rows).toHaveLength(13);
    expect(rows.slice(0, 3).map((r) => [r.group, r.name])).toEqual([
      ["general_chair", "Prasanna Ranjith Christodoss"],
      ["publication_chair", "Bishwajeet Pandey"],
      ["tpc_chair", "Tanvir Habib Sardar"],
    ]);
    const pc = rows.filter((r) => r.group === "program_committee");
    expect(pc).toHaveLength(10);
    expect(pc.every((r) => r.name === "To be announced")).toBe(true);
  });

  it("is idempotent", async () => {
    await seed();
    expect(await db.select().from(settings)).toHaveLength(1);
    expect(await db.select().from(importantDates)).toHaveLength(5);
    expect(await db.select().from(users)).toHaveLength(1);
    expect(await db.select().from(committeeMembers)).toHaveLength(13);
  });

  it("leaves an edited committee alone", async () => {
    await db.delete(committeeMembers).where(eq(committeeMembers.group, "program_committee"));
    await seed();
    expect(await db.select().from(committeeMembers)).toHaveLength(3);
  });
});
