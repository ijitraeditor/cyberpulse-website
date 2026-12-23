import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FeeTable } from "@/components/site/FeeTable";
import { DEFAULT_FEES_CENTS, DEFAULT_PRICES_CENTS, type PricingConfig } from "@/lib/pricing";

const config: PricingConfig = {
  prices: DEFAULT_PRICES_CENTS,
  ...DEFAULT_FEES_CENTS,
  opensAt: new Date("2027-04-15T04:00:00Z"),
  earlyBirdEndsAt: new Date("2027-06-01T03:59:00Z"),
  closesAt: new Date("2027-07-02T03:59:00Z"),
  inPersonClosed: false,
  registrationClosed: false,
};

describe("FeeTable", () => {
  it("shows every in-person price and the extra fees", () => {
    render(<FeeTable config={config} now={new Date("2027-05-01T12:00:00Z")} />);
    const table = screen.getByRole("table", { name: "Registration fees (USD)" });
    expect(within(table).getByRole("columnheader", { name: /Early Bird \(until May 31, 2027\)/ })).toBeInTheDocument();
    const row = within(table).getByRole("row", { name: /Academician, IEEE member/ });
    expect(row).toHaveTextContent("$650");
    expect(row).toHaveTextContent("$750");
    expect(table).toHaveTextContent("$1,295");
    expect(screen.getByText(/Virtual attendance: \$200 less than in person/)).toBeInTheDocument();
    expect(screen.getByText(/Extra paper: \$200 for each paper after the first/)).toBeInTheDocument();
    expect(screen.getByText(/Extra page: \$100 per page, up to 2 pages per paper/)).toBeInTheDocument();
  });

  it("marks the current period", () => {
    render(<FeeTable config={config} now={new Date("2027-06-10T12:00:00Z")} />);
    expect(screen.getByRole("columnheader", { name: /Regular.*current/i })).toBeInTheDocument();
  });
});
