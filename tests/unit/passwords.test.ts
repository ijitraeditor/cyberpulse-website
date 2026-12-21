import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { BCRYPT_COST, getDummyHash, hashPassword } from "@/lib/passwords";

describe("passwords", () => {
  it("dummy and real hashes share the same cost constant", async () => {
    expect(BCRYPT_COST).toBe(12);
    expect(bcrypt.getRounds(await getDummyHash())).toBe(BCRYPT_COST);
    expect(bcrypt.getRounds(await hashPassword("x"))).toBe(BCRYPT_COST);
  });
  it("memoizes the dummy hash", async () => {
    expect(await getDummyHash()).toBe(await getDummyHash());
  });
});
