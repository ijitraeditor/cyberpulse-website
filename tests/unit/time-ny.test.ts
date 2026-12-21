import { describe, expect, it } from "vitest";
import { nyWallToUtc, utcToNyWall } from "@/lib/time";

describe("New York wall time conversion", () => {
  it("July is EDT (UTC-4)", () => {
    expect(nyWallToUtc("2027-07-14T09:00")?.toISOString()).toBe("2027-07-14T13:00:00.000Z");
    expect(utcToNyWall(new Date("2027-07-14T13:00:00Z"))).toBe("2027-07-14T09:00");
  });
  it("January is EST (UTC-5)", () => {
    expect(nyWallToUtc("2027-01-14T09:00")?.toISOString()).toBe("2027-01-14T14:00:00.000Z");
    expect(utcToNyWall(new Date("2027-01-14T14:00:00Z"))).toBe("2027-01-14T09:00");
  });
  it("handles the day of a DST change", () => {
    expect(nyWallToUtc("2027-03-14T12:00")?.toISOString()).toBe("2027-03-14T16:00:00.000Z");
    expect(nyWallToUtc("2027-11-07T12:00")?.toISOString()).toBe("2027-11-07T17:00:00.000Z");
  });
  it("round-trips and handles blank/invalid", () => {
    expect(utcToNyWall(nyWallToUtc("2027-07-14T00:30")!)).toBe("2027-07-14T00:30");
    expect(nyWallToUtc("")).toBeNull();
    expect(nyWallToUtc("nope")).toBeNull();
    expect(utcToNyWall(null)).toBe("");
  });
});
