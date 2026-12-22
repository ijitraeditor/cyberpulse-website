// @vitest-environment node
// Real Auth.js and the real src/auth.ts: only the user lookup and Next's request APIs are faked.
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { resetRateLimits } from "@/lib/rate-limit";

const { verifyCredentials, headers, cookies } = vi.hoisted(() => ({
  verifyCredentials: vi.fn(),
  headers: vi.fn(),
  cookies: vi.fn(),
}));
vi.mock("@/db/queries/users", () => ({ verifyCredentials }));
vi.mock("next/headers", () => ({ headers, cookies }));

const ORIGIN = "http://localhost:3000";
const LIMITED = "Too many sign-in attempts. Please try again in a few minutes.";
const WRONG = "Email or password is incorrect";

let handlers: typeof import("@/auth").handlers;
let loginAction: typeof import("@/app/admin/login/actions").loginAction;

beforeAll(async () => {
  vi.stubEnv("AUTH_SECRET", "test-secret-test-secret-test-secret");
  vi.stubEnv("AUTH_URL", ORIGIN);
  ({ handlers } = await import("@/auth"));
  ({ loginAction } = await import("@/app/admin/login/actions"));
});
afterAll(() => vi.unstubAllEnvs());

beforeEach(() => {
  resetRateLimits();
  verifyCredentials.mockReset().mockResolvedValue(null);
  cookies.mockResolvedValue({ set: vi.fn() });
  // Auth.js logs every rejected sign-in.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

/** What an attacker does: fetch a CSRF token, then POST to the callback route. */
async function directPost(ip: string) {
  const csrf = await handlers.GET(new NextRequest(`${ORIGIN}/api/auth/csrf`));
  const { csrfToken } = await csrf.json();
  const cookie = csrf.headers
    .getSetCookie()
    .map((c) => c.split(";")[0])
    .join("; ");
  const res = await handlers.POST(
    new NextRequest(`${ORIGIN}/api/auth/callback/credentials`, {
      method: "POST",
      headers: { cookie, "content-type": "application/x-www-form-urlencoded", "x-forwarded-for": ip },
      body: new URLSearchParams({ csrfToken, email: "a@example.test", password: "guess" }),
    }),
  );
  return new URL(res.headers.get("location")!, ORIGIN).searchParams.get("code");
}

function viaForm(ip: string) {
  headers.mockResolvedValue(new Headers({ host: "localhost:3000", "x-forwarded-for": ip }));
  const fd = new FormData();
  fd.set("email", "a@example.test");
  fd.set("password", "guess");
  return loginAction({ error: null }, fd);
}

describe("sign-in rate limit", () => {
  it("refuses the 11th direct POST to the credentials callback without checking the password", async () => {
    for (let i = 0; i < 10; i++) expect(await directPost("203.0.113.7")).toBe("credentials");
    expect(await directPost("203.0.113.7")).toBe("rate_limited");
    expect(verifyCredentials).toHaveBeenCalledTimes(10);

    expect(await directPost("203.0.113.8")).toBe("credentials");
  });

  it("counts each form attempt once and shows the friendly message on the 11th", async () => {
    for (let i = 0; i < 10; i++) expect(await viaForm("203.0.113.7")).toEqual({ error: WRONG });
    expect(await viaForm("203.0.113.7")).toEqual({ error: LIMITED });
    expect(verifyCredentials).toHaveBeenCalledTimes(10);
  });

  it("shares one budget between the form and the callback route", async () => {
    for (let i = 0; i < 5; i++) await directPost("203.0.113.7");
    for (let i = 0; i < 5; i++) expect(await viaForm("203.0.113.7")).toEqual({ error: WRONG });
    expect(await viaForm("203.0.113.7")).toEqual({ error: LIMITED });
    expect(await directPost("203.0.113.7")).toBe("rate_limited");
    expect(verifyCredentials).toHaveBeenCalledTimes(10);
  });
});
