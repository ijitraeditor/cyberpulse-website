// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/font/google", () => {
  const font = () => ({ variable: "" });
  return { JetBrains_Mono: font, Noto_Sans: font, Space_Grotesk: font };
});

import { activeEdition } from "@/lib/edition";
import { siteUrl } from "@/lib/site-url";

afterEach(() => vi.unstubAllEnvs());

describe("activeEdition", () => {
  it.each([
    ["2028", 2028],
    ["", 2027],
    ["  ", 2027],
    ["abc", 2027],
    ["2027.5", 2027],
    ["0", 2027],
    ["-2027", 2027],
    ["99999", 2027],
  ])("reads %j as %i", (value, expected) => {
    vi.stubEnv("ACTIVE_EDITION", value);
    expect(activeEdition()).toBe(expected);
  });
});

describe("siteUrl", () => {
  it("is required in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SITE_URL", "");
    expect(() => siteUrl()).toThrow(/SITE_URL/);
    vi.stubEnv("SITE_URL", "https://example.org/");
    expect(siteUrl()).toBe("https://example.org");
  });

  it("defaults to localhost outside production", () => {
    vi.stubEnv("SITE_URL", "");
    expect(siteUrl()).toBe("http://localhost:3000");
  });
});

describe("root layout metadata", () => {
  const load = async (noindex: string) => {
    vi.stubEnv("SITE_NOINDEX", noindex);
    vi.resetModules();
    return (await import("@/app/layout")).metadata;
  };

  it("asks not to be indexed when SITE_NOINDEX=true", async () => {
    expect((await load("true")).robots).toEqual({ index: false, follow: false });
  });

  it("says nothing about robots otherwise", async () => {
    expect((await load("")).robots).toBeUndefined();
  });
});
