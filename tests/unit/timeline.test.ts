import { describe, expect, it } from "vitest";
import type { ImportantDate } from "@/db/schema";
import { getTimelineState } from "@/lib/timeline";

const make = (...days: string[]): ImportantDate[] =>
  days.map((date, i) => ({ id: i + 1, edition: 2027, label: `L${i}`, date, extended: false, sortOrder: i }));

const statuses = (today: string, dates = make("2027-03-15", "2027-04-30", "2027-05-31")) =>
  getTimelineState(dates, today).map((d) => d.status);

describe("getTimelineState", () => {
  it("marks past, next and upcoming", () => {
    expect(statuses("2027-04-01")).toEqual(["past", "next", "upcoming"]);
  });
  it("treats a deadline that is today as next", () => {
    expect(statuses("2027-03-15")).toEqual(["next", "upcoming", "upcoming"]);
  });
  it("marks everything past after the last date", () => {
    expect(statuses("2027-06-01")).toEqual(["past", "past", "past"]);
  });
  it("marks exactly one of two same-day deadlines as next", () => {
    expect(statuses("2027-05-01", make("2027-05-31", "2027-05-31"))).toEqual(["next", "upcoming"]);
  });
  it("returns [] for no dates and keeps the item fields", () => {
    expect(getTimelineState([], "2027-04-01")).toEqual([]);
    expect(getTimelineState(make("2027-03-15"), "2027-01-01")[0]).toMatchObject({ id: 1, label: "L0" });
  });
});
