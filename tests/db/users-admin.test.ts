import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { committeeMembers, contactMessages, sponsors, users } from "@/db/schema";
import { resetDb } from "./helpers";

const { auth, refresh } = vi.hoisted(() => ({ auth: vi.fn(), refresh: vi.fn() }));
vi.mock("@/auth", () => ({ auth: () => auth() }));
vi.mock("next/cache", () => ({ refresh, cacheTag: vi.fn(), cacheLife: vi.fn() }));

import {
  createUser,
  createUserAction,
  deleteUser,
  resetPassword,
  updateUserRole,
} from "@/app/admin/(protected)/users/actions";
import { countCommitteeMembers } from "@/db/queries/committee";
import { countUnreadMessages } from "@/db/queries/messages";
import { countSponsors } from "@/db/queries/sponsors";
import { listUsers, setUserRole, verifyCredentials } from "@/db/queries/users";
import { seed } from "@/db/seed";
import { requireRole } from "@/lib/auth-guard";

const DUPLICATE = { ok: false, errors: { email: ["A user with this email already exists"] } };
const LAST_ADMIN = { ok: false, errors: { form: ["At least one admin is required"] } };

async function addUser(email: string, role: "admin" | "editor") {
  const [{ id }] = await db
    .insert(users)
    .values({ name: email, email, role, passwordHash: await bcrypt.hash("correct-horse-battery", 4) })
    .$returningId();
  return id;
}
/** A session whose JWT claims `role`, which may be stale. */
const session = (id: number, role: "admin" | "editor" = "admin") => ({
  user: { id: String(id), name: "x", email: "x@x.org", role },
});
const rows = () => db.select().from(users).orderBy(users.id);
const roleOf = async (id: number) =>
  (await db.select().from(users).where(eq(users.id, id)))[0]?.role;

const newUser = { name: "Grace", email: "grace@x.org", role: "editor" as const, password: "twelve-chars" };

let admin: number;
beforeEach(async () => {
  await resetDb();
  admin = await addUser("admin@x.org", "admin");
  auth.mockReset().mockResolvedValue(session(admin));
  refresh.mockReset();
});

describe("createUser", () => {
  it("stores a lowercased, trimmed email and a hash that is not the password", async () => {
    expect(await createUser({ ...newUser, email: "  Grace@X.ORG " })).toEqual({ ok: true });
    const [, row] = await rows();
    expect(row).toMatchObject({ name: "Grace", email: "grace@x.org", role: "editor" });
    expect(row.passwordHash).not.toBe(newUser.password);
    expect(bcrypt.getRounds(row.passwordHash)).toBe(12);
    expect(await verifyCredentials("grace@x.org", newUser.password)).not.toBeNull();
    expect(refresh).toHaveBeenCalled();
  });

  it("rejects a duplicate email regardless of case", async () => {
    expect(await createUser({ ...newUser, email: "ADMIN@x.org" })).toEqual(DUPLICATE);
    expect(await rows()).toHaveLength(1);
  });

  it("rejects an 8 character password, a bad email, a blank name and an unknown role", async () => {
    const result = await createUser({ name: " ", email: "nope", role: "owner", password: "12345678" });
    expect(result).toMatchObject({
      ok: false,
      errors: {
        name: [expect.any(String)],
        email: [expect.any(String)],
        role: [expect.any(String)],
        password: ["Password must be at least 12 characters"],
      },
    });
    expect(await rows()).toHaveLength(1);
  });

  it("rejects a password longer than bcrypt reads", async () => {
    const result = await createUser({ ...newUser, password: "é".repeat(37) });
    expect(result).toMatchObject({ ok: false, errors: { password: [expect.any(String)] } });
  });

  it("works through the form adapter", async () => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(newUser)) fd.set(k, v);
    expect(await createUserAction(null, fd)).toEqual({ ok: true });
    expect(await rows()).toHaveLength(2);
  });

  it("never returns hashes from the list", async () => {
    const [first] = await listUsers();
    expect(first).toEqual({ id: admin, name: "admin@x.org", email: "admin@x.org", role: "admin", owner: true });
  });
});

describe("authorization", () => {
  it("refuses an editor on every action and changes nothing", async () => {
    const editor = await addUser("ed@x.org", "editor");
    auth.mockResolvedValue(session(editor, "editor"));
    const before = await rows();
    for (const call of [
      () => createUser(newUser),
      () => updateUserRole(editor, "admin"),
      () => resetPassword(admin, "another-long-password"),
      () => deleteUser(admin),
    ]) {
      await expect(call()).rejects.toMatchObject({ code: "FORBIDDEN" });
    }
    // The form adapter reports it on the form instead of throwing.
    expect(await createUserAction(null, new FormData())).toMatchObject({ ok: false });
    expect(await rows()).toEqual(before);
  });

  it("applies a demotion at once, whatever the session token says", async () => {
    const other = await addUser("b@x.org", "admin");
    expect(await updateUserRole(other, "editor")).toEqual({ ok: true });
    auth.mockResolvedValue(session(other, "admin"));
    await expect(createUser(newUser)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(requireRole("admin", "editor")).resolves.toMatchObject({ role: "editor" });
  });

  it("applies a deletion at once", async () => {
    const other = await addUser("b@x.org", "admin");
    expect(await deleteUser(other)).toEqual({ ok: true });
    auth.mockResolvedValue(session(other));
    await expect(createUser(newUser)).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
  });
});

describe("role changes and deletion", () => {
  it("will not demote or delete the only admin", async () => {
    expect(await updateUserRole(admin, "editor")).toEqual(LAST_ADMIN);
    expect(await deleteUser(admin)).toEqual(LAST_ADMIN);
    expect(await roleOf(admin)).toBe("admin");
  });

  it("will not let an admin demote or delete themselves", async () => {
    await addUser("b@x.org", "admin");
    expect(await updateUserRole(admin, "editor")).toEqual({
      ok: false,
      errors: { form: ["You can't demote your own account"] },
    });
    expect(await deleteUser(admin)).toEqual({
      ok: false,
      errors: { form: ["You can't delete your own account"] },
    });
    expect(await roleOf(admin)).toBe("admin");
  });

  it("promotes an editor and deletes one", async () => {
    const editor = await addUser("ed@x.org", "editor");
    expect(await updateUserRole(editor, "admin")).toEqual({ ok: true });
    expect(await roleOf(editor)).toBe("admin");
    expect(await updateUserRole(editor, "editor")).toEqual({ ok: true });
    expect(await deleteUser(editor)).toEqual({ ok: true });
    expect(await rows()).toHaveLength(1);
  });

  it("reports a missing user and rejects a bad role", async () => {
    for (const result of [
      await updateUserRole(999, "editor"),
      await deleteUser(-1),
      await resetPassword(999, "another-long-password"),
    ]) {
      expect(result).toMatchObject({ ok: false, errors: { form: [expect.stringContaining("no longer exists")] } });
    }
    expect(await updateUserRole(admin, "owner" as "admin")).toMatchObject({ ok: false });
  });

  it("keeps one admin when two admins demote each other at once", async () => {
    for (let i = 0; i < 5; i++) {
      await resetDb();
      const a = await addUser("a@x.org", "admin");
      const b = await addUser("b@x.org", "admin");
      const outcomes = await Promise.all([setUserRole(b, "editor", a), setUserRole(a, "editor", b)]);
      // Only the owner (a, the first admin) may demote another admin.
      // b is refused either way: as not the owner, or as the last admin once a has demoted b.
      expect(outcomes[0]).toBe("ok");
      expect(["not-owner", "last-admin"]).toContain(outcomes[1]);
      expect((await rows()).filter((u) => u.role === "admin")).toHaveLength(1);
    }
  });
});

describe("owner protection", () => {
  const NOT_OWNER = { ok: false, errors: { form: ["Only the owner can change another admin's account"] } };

  it("stops a second admin from demoting, deleting or resetting the password of the owner", async () => {
    const partner = await addUser("partner@x.org", "admin");
    auth.mockResolvedValue(session(partner));
    expect(await updateUserRole(admin, "editor")).toEqual(NOT_OWNER);
    expect(await deleteUser(admin)).toEqual(NOT_OWNER);
    expect(await resetPassword(admin, "a-brand-new-password")).toEqual(NOT_OWNER);
    expect(await roleOf(admin)).toBe("admin");
    expect(await verifyCredentials("admin@x.org", "correct-horse-battery")).not.toBeNull();
  });

  it("stops a second admin from changing any other admin", async () => {
    const partner = await addUser("partner@x.org", "admin");
    const third = await addUser("third@x.org", "admin");
    auth.mockResolvedValue(session(partner));
    expect(await updateUserRole(third, "editor")).toEqual(NOT_OWNER);
    expect(await deleteUser(third)).toEqual(NOT_OWNER);
    expect(await resetPassword(third, "a-brand-new-password")).toEqual(NOT_OWNER);
    expect(await roleOf(third)).toBe("admin");
  });

  it("lets a second admin manage editors and reset their own password", async () => {
    const partner = await addUser("partner@x.org", "admin");
    const editor = await addUser("ed@x.org", "editor");
    auth.mockResolvedValue(session(partner));
    expect(await resetPassword(partner, "partner-new-password")).toEqual({ ok: true });
    expect(await resetPassword(editor, "editor-new-password")).toEqual({ ok: true });
    expect(await deleteUser(editor)).toEqual({ ok: true });
  });

  it("lets the owner demote, delete and reset another admin", async () => {
    const partner = await addUser("partner@x.org", "admin");
    expect(await resetPassword(partner, "a-brand-new-password")).toEqual({ ok: true });
    expect(await updateUserRole(partner, "editor")).toEqual({ ok: true });
    await updateUserRole(partner, "admin");
    expect(await deleteUser(partner)).toEqual({ ok: true });
  });

  it("marks the owner in the user list", async () => {
    await addUser("partner@x.org", "admin");
    const list = await listUsers();
    expect(list.find((u) => u.id === admin)?.owner).toBe(true);
    expect(list.filter((u) => u.owner)).toHaveLength(1);
  });
});

describe("resetPassword", () => {
  it("replaces the hash and enforces the length", async () => {
    const [before] = await rows();
    expect(await resetPassword(admin, "12345678")).toEqual({
      ok: false,
      errors: { password: ["Password must be at least 12 characters"] },
    });
    expect((await rows())[0].passwordHash).toBe(before.passwordHash);
    expect(await resetPassword(admin, "a-brand-new-password")).toEqual({ ok: true });
    const [after] = await rows();
    expect(after.passwordHash).not.toBe("a-brand-new-password");
    expect(await verifyCredentials("admin@x.org", "a-brand-new-password")).not.toBeNull();
  });
});

describe("seed", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("stores the admin email lowercased and trimmed", async () => {
    await resetDb();
    vi.stubEnv("SEED_ADMIN_EMAIL", " Chair@Example.TEST ");
    await seed();
    await seed();
    expect((await rows()).map((u) => u.email)).toEqual(["chair@example.test"]);
  });
});

describe("dashboard counts", () => {
  it("counts this edition's members and sponsors, and unread messages", async () => {
    const member = { group: "advisory" as const, name: "n", title: "t", affiliation: "a", country: "c" };
    await db.insert(committeeMembers).values([member, member, { ...member, edition: 2026 }]);
    const sponsor = { tier: "gold" as const, name: "s", logoPath: "p", logoAlt: "a" };
    await db.insert(sponsors).values([sponsor, { ...sponsor, edition: 2026 }]);
    const message = { name: "n", email: "e@x.org", subject: "s", message: "m" };
    await db.insert(contactMessages).values([message, message, message, { ...message, readAt: new Date() }]);
    expect(await countCommitteeMembers()).toBe(2);
    expect(await countSponsors()).toBe(1);
    expect(await countUnreadMessages()).toBe(3);
  });
});
