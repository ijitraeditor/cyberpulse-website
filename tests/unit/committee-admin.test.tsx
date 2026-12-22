import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { saveMember, reorderMembers, toast } = vi.hoisted(() => ({
  saveMember: vi.fn(),
  reorderMembers: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@/app/admin/(protected)/committee/actions", () => ({ saveMember, reorderMembers }));
vi.mock("sonner", () => ({ toast }));

import { MemberForm } from "@/app/admin/(protected)/committee/MemberForm";
import { ReorderButtons } from "@/app/admin/(protected)/committee/ReorderButtons";

beforeEach(() => {
  saveMember.mockReset();
  reorderMembers.mockReset().mockResolvedValue({ ok: true });
  toast.success.mockReset();
  toast.error.mockReset();
});

describe("MemberForm", () => {
  it("keeps the input and ties the alt error to its field after a failed save", async () => {
    saveMember.mockResolvedValue({ ok: false, errors: { photoAlt: ["Describe the photo"] } });
    const user = userEvent.setup();
    render(<MemberForm />);
    await user.selectOptions(screen.getByLabelText("Group"), "advisory");
    await user.type(screen.getByLabelText("Name"), "Ada");
    await user.click(screen.getByRole("button", { name: "Add member" }));
    await screen.findByText("Describe the photo");
    const alt = screen.getByLabelText(/Alt text/);
    expect(alt).toHaveAttribute("aria-invalid", "true");
    expect(alt).toHaveAccessibleDescription(/Describe the photo/);
    expect(screen.getByLabelText("Name")).toHaveValue("Ada");
    expect(screen.getByLabelText("Group")).toHaveValue("advisory");
  });
});

describe("ReorderButtons", () => {
  const props = { group: "organizing" as const, ids: [5, 6, 7], name: "Ada" };

  it("swaps with the neighbour and announces the move", async () => {
    const user = userEvent.setup();
    render(<ReorderButtons {...props} index={1} />);
    screen.getByRole("button", { name: "Move Ada up" }).focus();
    await user.keyboard("{Enter}");
    expect(reorderMembers).toHaveBeenCalledWith("organizing", [6, 5, 7]);
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith("Moved Ada up"));
    await user.click(screen.getByRole("button", { name: "Move Ada down" }));
    expect(reorderMembers).toHaveBeenLastCalledWith("organizing", [5, 7, 6]);
  });

  it("does nothing past either end but stays focusable", async () => {
    const user = userEvent.setup();
    render(<ReorderButtons {...props} ids={[5]} index={0} />);
    for (const name of ["Move Ada up", "Move Ada down"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toHaveAttribute("aria-disabled", "true");
      await user.click(button);
    }
    expect(reorderMembers).not.toHaveBeenCalled();
  });

  it("reports a refused move", async () => {
    reorderMembers.mockResolvedValue({ ok: false, errors: { form: ["The list changed"] } });
    const user = userEvent.setup();
    render(<ReorderButtons {...props} index={0} />);
    await user.click(screen.getByRole("button", { name: "Move Ada down" }));
    await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith("The list changed"));
  });
});
