import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { lookupPaper, registerByBankTransfer, push } = vi.hoisted(() => ({
  lookupPaper: vi.fn(),
  registerByBankTransfer: vi.fn(),
  push: vi.fn(),
}));
vi.mock("@/app/(public)/registration/actions", () => ({ lookupPaper, registerByBankTransfer }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/app/(public)/registration/PayPalCheckout", () => ({
  PayPalCheckout: () => <p>PayPal buttons</p>,
}));

import { RegistrationForm } from "@/app/(public)/registration/RegistrationForm";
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
const now = new Date("2027-05-01T12:00:00Z");

beforeEach(() => {
  lookupPaper.mockReset().mockImplementation(async (id: string) => ({ ok: true, title: `Title ${id}` }));
  registerByBankTransfer.mockReset();
  push.mockReset();
});

describe("RegistrationForm", () => {
  it("hides papers for listeners and asks IEEE members for their number", async () => {
    const user = userEvent.setup();
    render(<RegistrationForm config={config} now={now} paypalClientId={null} />);
    await user.click(screen.getByRole("radio", { name: "Listener / Attendee" }));
    expect(screen.queryByRole("group", { name: "Papers" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("radio", { name: "Academician, IEEE member" }));
    expect(screen.getByLabelText("IEEE member number")).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Papers" })).toBeInTheDocument();
  });

  it("totals the spec example live: virtual, two papers, 2 extra pages", async () => {
    const user = userEvent.setup();
    render(<RegistrationForm config={config} now={now} paypalClientId={null} />);
    await user.click(screen.getByRole("radio", { name: "Academician, non-member" }));
    await user.click(screen.getByRole("radio", { name: "Virtual" }));
    await user.click(screen.getByRole("button", { name: "Add a paper" }));
    await user.click(screen.getByRole("button", { name: "Add a paper" }));
    const ids = screen.getAllByLabelText(/^Paper ID/);
    await user.type(ids[0], "P1");
    await user.tab();
    expect(await screen.findByText("Title P1")).toBeInTheDocument();
    await user.type(ids[1], "P2");
    await user.selectOptions(screen.getAllByLabelText(/^Extra pages/)[0], "2");
    expect(screen.getByRole("status", { name: "Price summary" })).toHaveTextContent("Total$950");
  });

  it("shows only bank transfer when PayPal is not configured", () => {
    render(<RegistrationForm config={config} now={now} paypalClientId={null} />);
    expect(screen.getByText("Online payment is not available yet.")).toBeInTheDocument();
    expect(screen.queryByText("PayPal buttons")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Paying from India? Register and pay by bank transfer" })).toBeInTheDocument();
  });

  it("shows PayPal when configured", () => {
    render(<RegistrationForm config={config} now={now} paypalClientId="client" />);
    expect(screen.getByText("PayPal buttons")).toBeInTheDocument();
  });

  it("disables in person when in-person places are full", () => {
    render(<RegistrationForm config={{ ...config, inPersonClosed: true }} now={now} paypalClientId={null} />);
    expect(screen.getByRole("radio", { name: /In person/ })).toBeDisabled();
    expect(screen.getByText("In-person places are full")).toBeInTheDocument();
  });

  it("shows server errors and goes to the confirmation page on success", async () => {
    const user = userEvent.setup();
    registerByBankTransfer.mockResolvedValueOnce({ ok: false, errors: { email: ["Enter a valid email address"] } });
    render(<RegistrationForm config={config} now={now} paypalClientId={null} />);
    const bank = screen.getByRole("button", { name: "Paying from India? Register and pay by bank transfer" });
    await user.click(bank);
    expect(await screen.findByText("Enter a valid email address")).toBeInTheDocument();
    registerByBankTransfer.mockResolvedValueOnce({ ok: true, regNo: "CP27-0001", token: "tok" });
    await user.click(bank);
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/registration/confirmation?reg=CP27-0001&t=tok"));
  });
});
