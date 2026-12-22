import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { saveKeynote, reorderKeynotes, toast } = vi.hoisted(() => ({
  saveKeynote: vi.fn(),
  reorderKeynotes: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@/app/admin/(protected)/keynotes/actions", () => ({ saveKeynote, reorderKeynotes }));
vi.mock("sonner", () => ({ toast }));

import { KeynoteForm } from "@/app/admin/(protected)/keynotes/KeynoteForm";
import type { Keynote } from "@/db/schema";

beforeEach(() => {
  saveKeynote.mockReset();
  toast.success.mockReset();
});

const speaker: Keynote = {
  id: 3, edition: 2027, name: "Ada", affiliation: "Engines", talkTitle: "Machines",
  startsAt: new Date("2027-07-14T14:00:00Z"), endsAt: null, bio: null, abstract: null,
  photoPath: null, photoAlt: null, sortOrder: 0,
};

describe("KeynoteForm", () => {
  it("labels the time fields as US Eastern time and keeps input after a failed save", async () => {
    saveKeynote.mockResolvedValue({ ok: false, errors: { endsAt: ["The end must be after the start"] } });
    const user = userEvent.setup();
    render(<KeynoteForm />);
    await user.type(screen.getByLabelText("Speaker name"), "Ada");
    await user.type(screen.getByLabelText("Talk title"), "Machines");
    await user.click(screen.getByRole("button", { name: "Add speaker" }));
    const end = screen.getByLabelText("Talk ends (US Eastern time)");
    await screen.findByText("The end must be after the start");
    expect(end).toHaveAttribute("aria-invalid", "true");
    expect(end).toHaveAccessibleDescription(/The end must be after the start/);
    expect(screen.getByLabelText("Speaker name")).toHaveValue("Ada");
    expect(screen.getByLabelText("Talk starts (US Eastern time)")).toHaveAttribute("type", "datetime-local");
  });

  it("shows a saved time back in Eastern wall time when editing", () => {
    render(<KeynoteForm keynote={speaker} />);
    expect(screen.getByLabelText("Talk starts (US Eastern time)")).toHaveValue("2027-07-14T10:00");
    expect(screen.getByLabelText("Talk ends (US Eastern time)")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();
  });
});
