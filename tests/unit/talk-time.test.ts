import { describe, expect, it } from "vitest";
import { formatTalkTime } from "@/lib/time";

// 10:00 AM EDT on July 14, 2027 = 14:00 UTC = 7:30 PM IST.
const start = new Date("2027-07-14T14:00:00Z");
const end = new Date("2027-07-14T15:00:00Z");

describe("formatTalkTime", () => {
  it("gives the time in US Eastern and India side by side", () => {
    expect(formatTalkTime(start, end)).toEqual({
      eastern: "Wed, Jul 14, 2027 · 10:00 AM – 11:00 AM ET",
      india: "Wed, Jul 14, 2027 · 7:30 PM – 8:30 PM IST",
    });
  });

  it("shows only the start when there is no end", () => {
    expect(formatTalkTime(start, null)).toEqual({
      eastern: "Wed, Jul 14, 2027 · 10:00 AM ET",
      india: "Wed, Jul 14, 2027 · 7:30 PM IST",
    });
  });

  it("names the next day in India for an evening talk in Pennsylvania", () => {
    // 4:00 PM EDT = 1:30 AM IST the next day.
    const late = new Date("2027-07-14T20:00:00Z");
    expect(formatTalkTime(late, null).india).toBe("Thu, Jul 15, 2027 · 1:30 AM IST");
  });

  it("adds the date to the end when it falls on another day in India", () => {
    const s = new Date("2027-07-14T18:00:00Z"); // 2:00 PM ET, 11:30 PM IST
    const e = new Date("2027-07-14T19:00:00Z"); // 3:00 PM ET, 12:30 AM IST next day
    expect(formatTalkTime(s, e).india).toBe("Wed, Jul 14, 2027 · 11:30 PM – Thu, Jul 15 · 12:30 AM IST");
  });
});
