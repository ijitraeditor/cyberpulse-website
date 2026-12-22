import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { createUserAction, resetPasswordAction, updateUserRole, toast } = vi.hoisted(() => ({
  createUserAction: vi.fn(),
  resetPasswordAction: vi.fn(),
  updateUserRole: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
}));
vi.mock("@/app/admin/(protected)/users/actions", () => ({
  createUserAction,
  resetPasswordAction,
  updateUserRole,
}));
vi.mock("sonner", () => ({ toast }));

import { ResetPassword } from "@/app/admin/(protected)/users/ResetPassword";
import { RoleButton } from "@/app/admin/(protected)/users/RoleButton";
import { UserForm } from "@/app/admin/(protected)/users/UserForm";

beforeEach(() => {
  createUserAction.mockReset();
  resetPasswordAction.mockReset();
  updateUserRole.mockReset();
  toast.success.mockReset();
  toast.error.mockReset();
});

describe("UserForm", () => {
  it("keeps the input and ties each error to its field after a failed save", async () => {
    createUserAction.mockResolvedValue({
      ok: false,
      errors: { email: ["A user with this email already exists"] },
    });
    const user = userEvent.setup();
    render(<UserForm />);
    await user.type(screen.getByLabelText("Name"), "Ada");
    await user.type(screen.getByLabelText("Email"), "ada@x.org");
    await user.selectOptions(screen.getByLabelText("Role"), "admin");
    const password = screen.getByLabelText("Password");
    expect(password).toHaveAttribute("type", "password");
    expect(password).toHaveAttribute("autocomplete", "new-password");
    expect(password).toHaveAccessibleDescription("At least 12 characters.");
    await user.type(password, "a-long-password");
    await user.click(screen.getByRole("button", { name: "Add user" }));
    await screen.findByText("A user with this email already exists");
    const email = screen.getByLabelText("Email");
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(email).toHaveAccessibleDescription("A user with this email already exists");
    expect(screen.getByLabelText("Name")).toHaveValue("Ada");
    expect(screen.getByLabelText("Role")).toHaveValue("admin");
  });
});

describe("ResetPassword", () => {
  it("shows the length error on the new password field", async () => {
    resetPasswordAction.mockResolvedValue({
      ok: false,
      errors: { password: ["Password must be at least 12 characters"] },
    });
    const user = userEvent.setup();
    render(<ResetPassword id={4} name="Ada" />);
    await user.click(screen.getByRole("button", { name: "Reset password for Ada" }));
    const input = await screen.findByLabelText("New password");
    expect(input).toHaveAttribute("autocomplete", "new-password");
    await user.type(input, "short");
    await user.click(screen.getByRole("button", { name: "Set password" }));
    await screen.findByText("Password must be at least 12 characters");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(/must be at least 12 characters/);
    expect(resetPasswordAction.mock.calls[0][0]).toBe(4);
  });
});

describe("RoleButton", () => {
  it("switches the role and announces it", async () => {
    updateUserRole.mockResolvedValue({ ok: true });
    const user = userEvent.setup();
    render(<RoleButton id={4} name="Ada" role="editor" />);
    await user.click(screen.getByRole("button", { name: "Make admin: Ada" }));
    expect(updateUserRole).toHaveBeenCalledWith(4, "admin");
    await vi.waitFor(() => expect(toast.success).toHaveBeenCalledWith("Ada is now an admin"));
  });

  it("reports a refusal", async () => {
    updateUserRole.mockResolvedValue({ ok: false, errors: { form: ["At least one admin is required"] } });
    const user = userEvent.setup();
    render(<RoleButton id={4} name="Ada" role="admin" />);
    await user.click(screen.getByRole("button", { name: "Make editor: Ada" }));
    await vi.waitFor(() => expect(toast.error).toHaveBeenCalledWith("At least one admin is required"));
  });
});
