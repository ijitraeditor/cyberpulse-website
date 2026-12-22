// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimits } from "@/lib/rate-limit";

const { signIn, headers, AuthError } = vi.hoisted(() => ({
  signIn: vi.fn(),
  headers: vi.fn(),
  AuthError: class AuthError extends Error {},
}));
vi.mock("@/auth", () => ({ signIn }));
vi.mock("next-auth", () => ({ AuthError }));
vi.mock("next/headers", () => ({ headers }));

import { loginAction } from "@/app/admin/login/actions";

const LIMITED = "Too many sign-in attempts. Please try again in a few minutes.";

function attempt() {
  const fd = new FormData();
  fd.set("email", "a@example.test");
  fd.set("password", "wrong");
  return loginAction({ error: null }, fd);
}

const from = (ip: string) => headers.mockResolvedValue(new Headers({ "x-forwarded-for": ip }));

describe("loginAction rate limit", () => {
  beforeEach(() => {
    resetRateLimits();
    signIn.mockReset().mockRejectedValue(new AuthError());
    from("203.0.113.7");
  });

  it("refuses the 11th attempt from one IP without checking the password", async () => {
    for (let i = 0; i < 10; i++) {
      expect(await attempt()).toEqual({ error: "Email or password is incorrect" });
    }
    expect(await attempt()).toEqual({ error: LIMITED });
    expect(signIn).toHaveBeenCalledTimes(10);

    from("203.0.113.8");
    expect(await attempt()).toEqual({ error: "Email or password is incorrect" });
  });
});
