import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

const { saveSettings } = vi.hoisted(() => ({ saveSettings: vi.fn() }));
vi.mock("@/app/admin/(protected)/settings/actions", () => ({ saveSettings }));
vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));

import { SettingsForm } from "@/app/admin/(protected)/settings/SettingsForm";

const defaults = {
  conferenceStartsAt: "",
  conferenceEndsAt: "",
  locationLine: "Stored place",
  submissionUrl: "",
  contactEmail: "",
  ieeeStatusText: "Stored status",
  payeeLegalName: "",
  payeeAddress: "",
  payeeTaxIds: "",
  bankTransferDetails: "",
};

describe("SettingsForm", () => {
  it("keeps the admin's input after a failed save", async () => {
    saveSettings.mockResolvedValue({ ok: false, errors: { contactEmail: ["Enter a valid email address"] } });
    const user = userEvent.setup();
    render(<SettingsForm defaults={defaults} />);
    const start = screen.getByLabelText(/Conference start/) as HTMLInputElement;
    const location = screen.getByLabelText("Location") as HTMLInputElement;
    const email = screen.getByLabelText("Contact email") as HTMLInputElement;
    await user.type(start, "2027-07-14T09:00");
    await user.clear(location);
    await user.type(location, "New place");
    await user.type(email, "not-an-email");
    await user.click(screen.getByRole("button", { name: "Save settings" }));

    await screen.findByText("Enter a valid email address");
    await screen.findByRole("button", { name: "Save settings" });
    expect(start.value).toBe("2027-07-14T09:00");
    expect(location.value).toBe("New place");
    expect(email.value).toBe("not-an-email");
    const sent = saveSettings.mock.calls[0][1] as FormData;
    expect(sent.get("locationLine")).toBe("New place");
  });
});

describe("SettingsForm form-level errors", () => {
  it("shows them", async () => {
    saveSettings.mockResolvedValue({ ok: false, errors: { form: ["Your session expired."] } });
    const user = userEvent.setup();
    render(<SettingsForm defaults={defaults} />);
    await user.click(screen.getByRole("button", { name: "Save settings" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Your session expired.");
  });
});
