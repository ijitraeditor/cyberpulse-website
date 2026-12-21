import { describe, expect, it } from "vitest";
import { getCountdown } from "@/lib/countdown";
import { formatDateRange, formatEventDate } from "@/lib/time";

const start = new Date("2027-07-14T13:00:00Z");
const end = new Date("2027-07-16T21:00:00Z");

describe("getCountdown", () => {
  it("is tba without a start date", () => {
    expect(getCountdown(null, null, new Date())).toEqual({ state: "tba" });
  });
  it("counts down to the start", () => {
    expect(getCountdown(start, end, new Date("2027-07-13T12:59:59Z"))).toEqual({
      state: "upcoming", days: 1, hours: 0, minutes: 0, seconds: 1,
    });
  });
  it("is live at start", () => {
    expect(getCountdown(start, end, start)).toEqual({ state: "live" });
  });
  it("is ended after the end", () => {
    expect(getCountdown(start, end, new Date("2027-07-17T00:00:00Z"))).toEqual({ state: "ended" });
  });
  it("is live after start when end is null", () => {
    expect(getCountdown(start, null, new Date("2027-08-01T00:00:00Z"))).toEqual({ state: "live" });
  });
});

describe("time formatting", () => {
  it("formats TBA range", () => {
    expect(formatDateRange(null, null)).toBe("July 2027 · Dates TBA");
  });
  it("formats a single date in New York time", () => {
    expect(formatEventDate(start)).toBe("July 14, 2027");
    expect(formatEventDate(new Date("2027-07-15T02:00:00Z"))).toBe("July 14, 2027");
  });
  it("formats ranges", () => {
    expect(formatDateRange(start, end)).toBe("July 14–16, 2027");
    expect(formatDateRange(start, null)).toBe("July 14, 2027");
    expect(formatDateRange(start, new Date("2027-08-02T15:00:00Z"))).toBe("July 14 – August 2, 2027");
  });
});
