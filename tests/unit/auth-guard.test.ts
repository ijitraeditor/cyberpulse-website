import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));

import { AuthGuardError, requireRole } from "@/lib/auth-guard";

const editor = { id: "2", name: "Ed", email: "ed@x.org", role: "editor" };

describe("requireRole", () => {
  beforeEach(() => authMock.mockReset());

  it("rejects with UNAUTHENTICATED when there is no session", async () => {
    authMock.mockResolvedValue(null);
    const err = await requireRole("admin").catch((e) => e);
    expect(err).toBeInstanceOf(AuthGuardError);
    expect(err.code).toBe("UNAUTHENTICATED");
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
  });
});
