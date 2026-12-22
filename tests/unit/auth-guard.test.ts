import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));
const findUserById = vi.fn();
vi.mock("@/db/queries/users", () => ({ findUserById: (id: number) => findUserById(id) }));

import { AuthGuardError, getCurrentUser, requireRole } from "@/lib/auth-guard";

const editor = { id: "2", name: "Ed", email: "ed@x.org", role: "editor" };
const row = { ...editor, id: 2 };

describe("requireRole", () => {
  beforeEach(() => {
    authMock.mockReset();
    findUserById.mockReset().mockResolvedValue(row);
  });

  it("rejects with UNAUTHENTICATED when there is no session", async () => {
    authMock.mockResolvedValue(null);
    const err = await requireRole("admin").catch((e) => e);
    expect(err).toBeInstanceOf(AuthGuardError);
    expect(err.code).toBe("UNAUTHENTICATED");
    expect(findUserById).not.toHaveBeenCalled();
  });

  it("rejects with FORBIDDEN when an editor requires admin", async () => {
    authMock.mockResolvedValue({ user: editor });
    const err = await requireRole("admin").catch((e) => e);
    expect(err).toBeInstanceOf(AuthGuardError);
    expect(err.code).toBe("FORBIDDEN");
  });

  it("resolves to the user when the role is allowed", async () => {
    authMock.mockResolvedValue({ user: editor });
    await expect(requireRole("admin", "editor")).resolves.toEqual(editor);
    expect(findUserById).toHaveBeenCalledTimes(1);
    expect(findUserById).toHaveBeenCalledWith(2);
  });

  it("uses the stored role, not the one in the token", async () => {
    authMock.mockResolvedValue({ user: { ...editor, role: "admin" } });
    await expect(requireRole("admin")).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(getCurrentUser()).resolves.toEqual(editor);
  });

  it("rejects with UNAUTHENTICATED when the user no longer exists", async () => {
    authMock.mockResolvedValue({ user: editor });
    findUserById.mockResolvedValue(null);
    await expect(requireRole("admin", "editor")).rejects.toMatchObject({ code: "UNAUTHENTICATED" });
    await expect(getCurrentUser()).resolves.toBeNull();
  });
});
