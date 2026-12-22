import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { MobileNav } from "@/components/site/MobileNav";
import { CTA, NAV_ITEMS, flattenNav } from "@/lib/nav";

describe("NAV_ITEMS", () => {
  it("matches the spec", () => {
    expect(flattenNav(NAV_ITEMS).map((i) => i.href)).toEqual([
      "/about",
      "/call-for-papers",
      "/keynotes",
      "/program",
      "/committees",
      "/venue",
      "/contact",
    ]);
    expect(CTA).toEqual({ label: "Register", href: "/registration" });
  });
});

describe("Header", () => {
  it("renders a link for every nav href", () => {
    render(<Header />);
    for (const { href } of flattenNav(NAV_ITEMS)) {
      expect(document.querySelector(`a[href="${href}"]`)).not.toBeNull();
    }
  });

  it("has a Register link to /registration", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: "Register" })).toHaveAttribute("href", "/registration");
  });

  it("names the organizer", () => {
    render(<Header />);
    const line = screen.getByText(/Organized by Futuregen Research Foundation/);
    // Shown at every width, so nothing may hide it on small screens.
    expect(line.className.split(" ")).not.toContain("hidden");
  });

  it("has a skip link to #main", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: "Skip to content" })).toHaveAttribute("href", "#main");
  });
});

describe("MobileNav", () => {
  it("opens a dialog with all links and closes on Escape", async () => {
    const user = userEvent.setup();
    render(<MobileNav />);
    await user.click(screen.getByRole("button", { name: "Open menu" }));
    const dialog = await screen.findByRole("dialog");
    for (const { href } of flattenNav(NAV_ITEMS)) {
      expect(dialog.querySelector(`a[href="${href}"]`)).not.toBeNull();
    }
    expect(within(dialog).getByRole("link", { name: "About" })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("Footer", () => {
  it("states the venue without claiming Messiah hosts", () => {
    const { container } = render(<Footer />);
    expect(screen.getByText(/Venue: Messiah University/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/hosted by messiah/i);
    expect(container.textContent).toMatch(/Futuregen Research Foundation/);
  });

  it("shows the venue line it is given", () => {
    render(<Footer locationLine="Some Hall · Harrisburg, PA" />);
    expect(screen.getByText("Venue: Some Hall · Harrisburg, PA")).toBeInTheDocument();
  });

  it("shows the contact email only when provided", () => {
    const { rerender } = render(<Footer />);
    expect(screen.queryByRole("link", { name: "hello@example.org" })).toBeNull();
    rerender(<Footer contactEmail="hello@example.org" />);
    expect(screen.getByRole("link", { name: "hello@example.org" })).toHaveAttribute(
      "href",
      "mailto:hello@example.org",
    );
  });

  it("links privacy and terms", () => {
    render(<Footer />);
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
  });
});
