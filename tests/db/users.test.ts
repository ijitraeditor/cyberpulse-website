import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it } from "vitest";
import { db } from "@/db";
import { verifyCredentials } from "@/db/queries/users";
import { users } from "@/db/schema";
import { resetDb } from "./helpers";

describe("verifyCredentials", () => {
  beforeEach(async () => {
    await resetDb();
    await db.insert(users).values({
      name: "Ada Admin",
      email: "admin@x.org",
      passwordHash: await bcrypt.hash("correct-horse", 4),
      role: "admin",
    });
  });

  it("returns the user for the right password", async () => {
    const u = await verifyCredentials("admin@x.org", "correct-horse");
    expect(u).toEqual({
      id: expect.any(String),
      name: "Ada Admin",
      email: "admin@x.org",
      role: "admin",
    });
  });

  it("returns null for a wrong password", async () => {
    expect(await verifyCredentials("admin@x.org", "nope")).toBeNull();
  });

  it("returns null for an unknown email", async () => {
    expect(await verifyCredentials("who@x.org", "correct-horse")).toBeNull();
  });

  it("matches email case-insensitively", async () => {
    const u = await verifyCredentials("ADMIN@X.ORG", "correct-horse");
    expect(u?.email).toBe("admin@x.org");
  });
});
