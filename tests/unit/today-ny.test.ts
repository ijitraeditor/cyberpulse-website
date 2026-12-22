import { describe, expect, it } from "vitest";
import { todayInNewYork } from "@/lib/time";

describe("todayInNewYork", () => {
  it("uses the New York calendar day, not UTC", () => {
    expect(todayInNewYork(new Date("2027-03-16T03:59:00Z"))).toBe("2027-03-15"); // 23:59 EDT
    expect(todayInNewYork(new Date("2027-03-16T04:00:00Z"))).toBe("2027-03-16");
    expect(todayInNewYork(new Date("2027-01-01T04:30:00Z"))).toBe("2026-12-31"); // EST
  });
});
