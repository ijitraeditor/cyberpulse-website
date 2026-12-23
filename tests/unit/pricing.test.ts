import { describe, expect, it } from "vitest";
import {
  DEFAULT_FEES_CENTS,
  DEFAULT_PRICES_CENTS,
  formatUsd,
  getPrice,
  periodAt,
  registrationState,
  type PricingConfig,
} from "@/lib/pricing";

const cfg: PricingConfig = {
  prices: DEFAULT_PRICES_CENTS,
  ...DEFAULT_FEES_CENTS,
  opensAt: new Date("2027-04-15T04:00:00Z"),
  earlyBirdEndsAt: new Date("2027-06-01T03:59:00Z"),
  closesAt: new Date("2027-07-02T03:59:00Z"),
  inPersonClosed: false,
  registrationClosed: false,
};
const early = new Date("2027-05-01T12:00:00Z");
const regular = new Date("2027-06-15T12:00:00Z");

describe("getPrice", () => {
  it("prices academic early in person", () => {
    expect(getPrice({ category: "academic", mode: "in_person", now: early, papers: [] }, cfg).totalCents).toBe(75000);
  });

  it("applies the virtual discount", () => {
    const p = getPrice({ category: "industry_ieee", mode: "virtual", now: regular, papers: [] }, cfg);
    expect(p.discountCents).toBe(20000);
    expect(p.totalCents).toBe(99900);
  });

  it("matches the spec example: virtual, two papers, two extra pages", () => {
    const p = getPrice(
      { category: "academic", mode: "virtual", now: early, papers: [{ extraPages: 2 }, { extraPages: 0 }] },
      cfg,
    );
    expect(p).toEqual({
      period: "early",
      baseCents: 75000,
      discountCents: 20000,
      extraPapersCents: 20000,
      extraPagesCents: 20000,
      totalCents: 95000,
    });
  });

  it("never discounts below zero", () => {
    const p = getPrice(
      { category: "listener", mode: "virtual", now: early, papers: [] },
      { ...cfg, virtualDiscountCents: 999999 },
    );
    expect(p.discountCents).toBe(35000);
    expect(p.totalCents).toBe(0);
  });

  it("refuses papers for a listener and bad extra pages", () => {
    expect(() => getPrice({ category: "listener", mode: "in_person", now: early, papers: [{ extraPages: 0 }] }, cfg)).toThrow();
    expect(() => getPrice({ category: "student", mode: "in_person", now: early, papers: [{ extraPages: 3 }] }, cfg)).toThrow();
    expect(() => getPrice({ category: "student", mode: "in_person", now: early, papers: [{ extraPages: 1.5 }] }, cfg)).toThrow();
  });
});

describe("periods and state", () => {
  it("keeps the Early Bird end minute inclusive in daylight time", () => {
    expect(periodAt(new Date("2027-06-01T03:59:30Z"), cfg)).toBe("early");
    expect(periodAt(new Date("2027-06-01T04:00:00Z"), cfg)).toBe("regular");
  });

  it("opens and closes on time", () => {
    expect(registrationState(new Date("2027-04-15T03:59:59Z"), cfg)).toBe("not_open");
    expect(registrationState(new Date("2027-04-15T04:00:00Z"), cfg)).toBe("open");
    expect(registrationState(new Date("2027-07-02T03:59:59Z"), cfg)).toBe("open");
    expect(registrationState(new Date("2027-07-02T04:00:00Z"), cfg)).toBe("closed");
    expect(registrationState(early, { ...cfg, registrationClosed: true })).toBe("closed");
  });
});

describe("formatUsd", () => {
  it("formats whole and fractional dollars", () => {
    expect(formatUsd(109900)).toBe("$1,099");
    expect(formatUsd(5050)).toBe("$50.50");
    expect(formatUsd(0)).toBe("$0");
  });
});
