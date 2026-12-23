import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/admin/(protected)/settings/pricing-actions", () => ({ savePricing: vi.fn() }));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

import { PricingForm, type PricingDefaults } from "@/app/admin/(protected)/settings/PricingForm";
import { CATEGORIES, DEFAULT_PRICES_CENTS } from "@/lib/pricing";

const defaults: PricingDefaults = {
  prices: Object.fromEntries(
    CATEGORIES.map((c) => [c, { early: DEFAULT_PRICES_CENTS[c].early / 100, regular: DEFAULT_PRICES_CENTS[c].regular / 100 }]),
  ) as PricingDefaults["prices"],
  virtualDiscount: 200,
  extraPaperFee: 200,
  extraPageFee: 100,
  opensAt: "2027-04-15T00:00",
  earlyBirdEndsAt: "2027-05-31T23:59",
  closesAt: "2027-07-01T23:59",
  inPersonClosed: false,
  registrationClosed: false,
};

describe("PricingForm", () => {
  it("shows 12 labelled price inputs in dollars", () => {
    render(<PricingForm defaults={defaults} />);
    expect(screen.getByLabelText("Academician, IEEE member: Early Bird")).toHaveValue(650);
    expect(screen.getByLabelText("Industry, non-member: Regular")).toHaveValue(1295);
    expect(screen.getAllByRole("spinbutton", { name: /: (Early Bird|Regular)$/ })).toHaveLength(12);
  });

  it("shows the fees, dates and closing switches", () => {
    render(<PricingForm defaults={defaults} />);
    expect(screen.getByLabelText("Virtual discount (USD)")).toHaveValue(200);
    expect(screen.getByLabelText("Extra page fee (USD, per page)")).toHaveValue(100);
    expect(screen.getByLabelText("Early Bird ends (US Eastern time)")).toHaveValue("2027-05-31T23:59");
    expect(screen.getByRole("checkbox", { name: "Close in-person registration" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Close all registration" })).not.toBeChecked();
    expect(screen.getByRole("button", { name: "Save fees" })).toBeInTheDocument();
  });
});
