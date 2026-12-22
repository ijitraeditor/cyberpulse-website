import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock(), signOut: vi.fn() }));
const findUserById = vi.fn();
vi.mock("@/db/queries/users", () => ({ findUserById: (id: number) => findUserById(id) }));
const redirectMock = vi.fn((url: string) => {
  throw new Error(`REDIRECT:${url}`);
});
vi.mock("next/navigation", () => ({ redirect: (u: string) => redirectMock(u) }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

import { ProtectedShell } from "@/components/admin/ProtectedShell";

describe("ProtectedShell", () => {
  beforeEach(() => {
    authMock.mockReset();
    redirectMock.mockClear();
    findUserById.mockReset().mockResolvedValue({ id: 1, name: "Ed", email: "e@x.org", role: "editor" });
  });

  it("redirects to /admin/login without a session", async () => {
    authMock.mockResolvedValue(null);
    await expect(ProtectedShell({ children: "x" })).rejects.toThrow("REDIRECT:/admin/login");
  });

  it("renders skip link, main landmark and children with a session", async () => {
    authMock.mockResolvedValue({ user: { id: "1", name: "Ed", email: "e@x.org", role: "editor" } });
    render(await ProtectedShell({ children: <p>hello</p> }));
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
    expect(screen.getByRole("main")).toHaveAttribute("id", "main");
    expect(screen.getByText("hello")).toBeInTheDocument();
    expect(screen.queryByText("Settings")).toBeNull();
  });

  it("shows the stored role, not the one in the token", async () => {
    authMock.mockResolvedValue({ user: { id: "1", name: "Ed", email: "e@x.org", role: "admin" } });
    render(await ProtectedShell({ children: "x" }));
    expect(screen.getByText("Ed (editor)")).toBeInTheDocument();
    expect(screen.queryByText("Settings")).toBeNull();
  });

  it("redirects when the signed-in user has been deleted", async () => {
    authMock.mockResolvedValue({ user: { id: "1", name: "Ed", email: "e@x.org", role: "admin" } });
    findUserById.mockResolvedValue(null);
    await expect(ProtectedShell({ children: "x" })).rejects.toThrow("REDIRECT:/admin/login");
  });
});
