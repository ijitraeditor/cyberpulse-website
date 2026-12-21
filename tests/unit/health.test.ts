import { beforeEach, describe, expect, it, vi } from "vitest";

const execute = vi.fn();
vi.mock("@/db", () => ({ db: { execute: (...a: unknown[]) => execute(...a) } }));
vi.mock("next/server", () => ({
  connection: vi.fn().mockResolvedValue(undefined),
  NextResponse: { json: (body: unknown, init?: ResponseInit) => Response.json(body, init) },
}));

import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  beforeEach(() => {
    execute.mockReset();
  });

  it("returns 200 ok when the database responds", async () => {
    execute.mockResolvedValue([[{ 1: 1 }]]);
    const res = await GET();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, db: true });
  });

  it("returns 503 when the database query fails", async () => {
    execute.mockImplementation(() => Promise.reject(new Error("down")));
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ ok: false, db: false });
  });
});
