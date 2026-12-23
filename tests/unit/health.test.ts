import { beforeEach, describe, expect, it, vi } from "vitest";

const execute = vi.fn();
const auth = vi.fn();
vi.mock("@/auth", () => ({ auth: () => auth() }));
vi.mock("@/db", () => ({ db: { execute: (...a: unknown[]) => execute(...a) } }));
vi.mock("next/server", () => ({
  connection: vi.fn().mockResolvedValue(undefined),
  NextResponse: { json: (body: unknown, init?: ResponseInit) => Response.json(body, init) },
}));

import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  beforeEach(() => {
    execute.mockReset();
    auth.mockReset().mockResolvedValue(null);
    process.env.AUTH_SECRET = "x";
  });

  it("returns 200 ok when the database responds", async () => {
    execute.mockResolvedValue([[{ 1: 1 }]]);
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, db: true, auth: "ok", authSecret: true });
  });

  it("returns 503 when the database query fails", async () => {
    execute.mockImplementation(() => Promise.reject(new Error("down")));
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, db: false, auth: "ok", authSecret: true });
  });

  it("names the login system's error without revealing any value", async () => {
    execute.mockResolvedValue([[{ 1: 1 }]]);
    class MissingSecret extends Error {}
    auth.mockRejectedValue(new MissingSecret("Please define a `secret`"));
    delete process.env.AUTH_SECRET;
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, db: true, auth: "MissingSecret", authSecret: false });
  });
});
