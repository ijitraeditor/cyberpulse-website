import { and, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/db";
import { papers, registrationConfig, registrationPrices } from "@/db/schema";
import { seed } from "@/db/seed";
import { resetDb } from "./helpers";

describe("registration schema and seed", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("seeds 12 prices and the fee config", async () => {
    await seed();
    const prices = await db.select().from(registrationPrices).where(eq(registrationPrices.edition, 2027));
    expect(prices).toHaveLength(12);
    const p = prices.find((r) => r.category === "academic_ieee" && r.period === "early");
    expect(p?.amountCents).toBe(65000);
    const [cfg] = await db.select().from(registrationConfig).where(eq(registrationConfig.edition, 2027));
    expect(cfg.virtualDiscountCents).toBe(20000);
    expect(cfg.earlyBirdEndsAt.toISOString()).toBe("2027-06-01T03:59:00.000Z");
  });

  it("re-seeding keeps 12 rows and keeps an edited price", async () => {
    await seed();
    const where = and(
      eq(registrationPrices.edition, 2027),
      eq(registrationPrices.category, "academic"),
      eq(registrationPrices.period, "early"),
    );
    await db.update(registrationPrices).set({ amountCents: 70000 }).where(where);
    await seed();
    expect(await db.select().from(registrationPrices)).toHaveLength(12);
    const [r] = await db.select().from(registrationPrices).where(where);
    expect(r.amountCents).toBe(70000);
  });

  it("rejects a duplicate paper id in one edition", async () => {
    await db.insert(papers).values({ edition: 2027, paperId: "P1", title: "A", authors: "", authorEmails: "" });
    await expect(
      db.insert(papers).values({ edition: 2027, paperId: "P1", title: "B", authors: "", authorEmails: "" }),
    ).rejects.toThrow();
  });
});
