import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AdminError from "@/app/admin/(protected)/error";

describe("AdminError", () => {
  it("says the action failed without blaming the session, and shows the error reference", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const error = Object.assign(new Error("boom"), { digest: "abc123" });
    render(<AdminError error={error} retry={() => {}} />);
    expect(screen.queryByText(/session may have expired/i)).not.toBeInTheDocument();
    expect(screen.getByText(/may not have been saved/i)).toBeInTheDocument();
    expect(screen.getByText(/abc123/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try again" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /sign in again/i })).toHaveAttribute("href", "/admin/login");
  });
});
