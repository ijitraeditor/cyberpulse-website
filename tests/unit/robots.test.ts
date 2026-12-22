import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";

afterEach(() => vi.unstubAllEnvs());

describe("robots", () => {
  it("disallows everything when SITE_NOINDEX is true", () => {
    vi.stubEnv("SITE_NOINDEX", "true");
    expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
    expect(robots().sitemap).toBeUndefined();
  });

  it("allows everything except /admin otherwise", () => {
    vi.stubEnv("SITE_NOINDEX", undefined);
    vi.stubEnv("SITE_URL", "https://example.org/");
    const result = robots();
    expect(result.rules).toEqual({ userAgent: "*", allow: "/", disallow: ["/admin"] });
    expect(result.sitemap).toBe("https://example.org/sitemap.xml");
  });
});

describe("sitemap", () => {
  it("lists every public route and nothing under /admin", () => {
    vi.stubEnv("SITE_URL", "https://example.org");
    expect(sitemap().map((e) => new URL(e.url).pathname)).toEqual([
      "/",
      "/about",
      "/call-for-papers",
      "/submission",
      "/committees",
      "/venue",
      "/contact",
      "/registration",
      "/program",
      "/keynotes",
      "/privacy",
      "/terms",
    ]);
  });
});
