import { and, eq } from "drizzle-orm";
import { fileURLToPath } from "node:url";
import { db, pool } from "./index";
import { activeEdition } from "../lib/edition";
import { hashPassword } from "../lib/passwords";
import {
  committeeMembers,
  importantDates,
  registrationConfig,
  registrationPrices,
  settings,
  sponsorTiers,
  users,
} from "./schema";
import { CATEGORIES, DEFAULT_DATES_NY, DEFAULT_FEES_CENTS, DEFAULT_PRICES_CENTS, PERIODS } from "../lib/pricing";
import { nyWallToUtc } from "../lib/time";
import { COMMITTEE_SEED } from "../lib/committee";
import { DEFAULT_BENEFITS, SPONSOR_TIERS } from "../lib/sponsors";

const EDITION = activeEdition();

const DATES: { label: string; date: string }[] = [
  { label: "Paper submission", date: "2027-03-15" },
  { label: "Acceptance notification", date: "2027-04-30" },
  { label: "Visa letter requests", date: "2027-05-15" },
  { label: "Camera-ready & author registration", date: "2027-05-31" },
  { label: "Early Bird ends", date: "2027-05-31" },
];

/** Idempotent: safe to run repeatedly. */
export async function seed(): Promise<void> {
  await db
    .insert(settings)
    .values({
      id: 1,
      edition: EDITION,
      locationLine: "Messiah University · Mechanicsburg, PA",
      ieeeStatusText: "IEEE technical co-sponsorship requested",
    })
    .onDuplicateKeyUpdate({ set: { id: 1 } }); // keep existing values

  for (const [i, d] of DATES.entries()) {
    const existing = await db
      .select({ id: importantDates.id })
      .from(importantDates)
      .where(and(eq(importantDates.edition, EDITION), eq(importantDates.label, d.label)))
      .limit(1);
    if (existing.length === 0) {
      await db.insert(importantDates).values({ edition: EDITION, ...d, sortOrder: i });
    }
  }

  for (const name of SPONSOR_TIERS) {
    const existing = await db
      .select({ id: sponsorTiers.id })
      .from(sponsorTiers)
      .where(and(eq(sponsorTiers.edition, EDITION), eq(sponsorTiers.name, name)))
      .limit(1);
    if (existing.length === 0) {
      await db.insert(sponsorTiers).values({ edition: EDITION, name, benefits: DEFAULT_BENEFITS });
    }
  }

  // Fees: insert missing rows only, so organizer edits stick.
  await db
    .insert(registrationPrices)
    .values(
      CATEGORIES.flatMap((category) =>
        PERIODS.map((period) => ({
          edition: EDITION,
          category,
          period,
          amountCents: DEFAULT_PRICES_CENTS[category][period],
        })),
      ),
    )
    .onDuplicateKeyUpdate({ set: { edition: EDITION } });
  const ny = (wall: string) => {
    const d = nyWallToUtc(wall);
    if (!d) throw new Error(`Bad default date ${wall}`);
    return d;
  };
  await db
    .insert(registrationConfig)
    .values({
      edition: EDITION,
      ...DEFAULT_FEES_CENTS,
      opensAt: ny(DEFAULT_DATES_NY.opensAt),
      earlyBirdEndsAt: ny(DEFAULT_DATES_NY.earlyBirdEndsAt),
      closesAt: ny(DEFAULT_DATES_NY.closesAt),
    })
    .onDuplicateKeyUpdate({ set: { edition: EDITION } });

  // Only for an edition with no committee yet, so organizer edits and deletions stick.
  const anyMember = await db
    .select({ id: committeeMembers.id })
    .from(committeeMembers)
    .where(eq(committeeMembers.edition, EDITION))
    .limit(1);
  if (anyMember.length === 0) {
    await db
      .insert(committeeMembers)
      .values(COMMITTEE_SEED.map((m, i) => ({ edition: EDITION, ...m, sortOrder: i })));
  }

  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error("SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set");
  }
  const hash = await hashPassword(password);
  await db
    .insert(users)
    .values({ name: "Admin", email, passwordHash: hash, role: "admin" })
    .onDuplicateKeyUpdate({ set: { email } }); // never overwrite an existing user
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  seed()
    .then(() => console.log("Seed complete"))
    .catch((e) => {
      console.error(e);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
