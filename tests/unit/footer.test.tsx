import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { pathname } = vi.hoisted(() => ({ pathname: { value: "/venue" } }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";

describe("Header (redesign)", () => {
  it("is solid navy on the home page too", () => {
    pathname.value = "/";
    render(<Header />);
    const header = screen.getByRole("banner");
    expect(header).toHaveClass("bg-navy-deep");
    expect(header.className).not.toMatch(/bg-transparent|fixed/);
  });

  it("marks the current page", () => {
    pathname.value = "/venue";
    render(<Header />);
    const nav = screen.getByRole("navigation", { name: "Primary" });
    const venue = [...nav.querySelectorAll("a")].find((a) => a.textContent === "Venue");
    expect(venue).toHaveAttribute("aria-current", "page");
    const about = [...nav.querySelectorAll("a")].find((a) => a.textContent === "About");
    expect(about).not.toHaveAttribute("aria-current");
  });
});

describe("Footer (redesign)", () => {
  it("has Conference, Authors and Attend columns and keeps the organizer and venue lines", () => {
    render(<Footer locationLine="Messiah University · Mechanicsburg, PA" />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Conference",
      "Authors",
      "Attend",
    ]);
    expect(screen.getByText("Organized by Futuregen Research Foundation (India)")).toBeInTheDocument();
    expect(screen.getByText("Venue: Messiah University · Mechanicsburg, PA")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    expect(screen.getByRole("link", { name: "Terms" })).toHaveAttribute("href", "/terms");
    expect(screen.getByRole("link", { name: "Important dates" })).toHaveAttribute("href", "/call-for-papers#key-dates");
  });
});
