import { beforeEach, describe, expect, it } from "vitest";
import { clientIp } from "@/lib/client-ip";
import { rateLimit, resetRateLimits } from "@/lib/rate-limit";

const WINDOW = 10 * 60 * 1000;

describe("rateLimit", () => {
  beforeEach(() => resetRateLimits());

  it("allows 5 calls and refuses the 6th inside the window", () => {
    for (let i = 0; i < 5; i++) expect(rateLimit("a", 5, WINDOW, 1000 + i).allowed).toBe(true);
    expect(rateLimit("a", 5, WINDOW, 2000)).toEqual({ allowed: false, retryAfterMs: WINDOW - 1000 });
  });

  it("allows again after the window passes, sliding one call at a time", () => {
    for (let i = 0; i < 5; i++) rateLimit("a", 5, WINDOW, i * 1000);
    // Refused calls are not counted, so hammering does not extend the block.
    expect(rateLimit("a", 5, WINDOW, WINDOW - 1).allowed).toBe(false);
    expect(rateLimit("a", 5, WINDOW, WINDOW).allowed).toBe(true);
    expect(rateLimit("a", 5, WINDOW, WINDOW).allowed).toBe(false);
  });

  it("keeps keys independent", () => {
    for (let i = 0; i < 5; i++) rateLimit("a", 5, WINDOW, 0);
    expect(rateLimit("b", 5, WINDOW, 0)).toEqual({ allowed: true, retryAfterMs: 0 });
  });
});

describe("clientIp", () => {
  const ip = (h: Record<string, string>) => clientIp(new Headers(h));

  it("takes the first x-forwarded-for value, then x-real-ip, then unknown", () => {
    expect(ip({ "x-forwarded-for": " 203.0.113.7 , 10.0.0.1", "x-real-ip": "10.0.0.2" })).toBe("203.0.113.7");
    expect(ip({ "x-real-ip": "10.0.0.2" })).toBe("10.0.0.2");
    expect(ip({ "x-forwarded-for": "" })).toBe("unknown");
    expect(ip({})).toBe("unknown");
  });
});
