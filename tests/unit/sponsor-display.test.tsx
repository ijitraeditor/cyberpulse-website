import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LogoStrip } from "@/components/site/LogoStrip";
import { SponsorTiers } from "@/components/site/SponsorTiers";

const sponsor = {
  id: 1,
  edition: 2027,
  tier: "gold" as const,
  name: "Acme",
  url: "https://acme.example",
  logoPath: "/uploads/sponsors/a.png",
  logoAlt: "Acme logo",
  sortOrder: 0,
};

describe("LogoStrip", () => {
  it("shows logos with alt text, linked when the sponsor has a URL", () => {
    render(<LogoStrip sponsors={[sponsor, { ...sponsor, id: 2, url: null, logoAlt: "Beta logo" }]} />);
    expect(screen.getByRole("link", { name: "Acme logo" })).toHaveAttribute("href", "https://acme.example");
    expect(screen.getByRole("img", { name: "Beta logo" }).closest("a")).toBeNull();
    expect(screen.queryByText("IEEE (co-sponsorship requested)")).toBeNull();
  });

  it("adds the two labeled placeholders, with no logo images", () => {
    render(<LogoStrip sponsors={[]} indexingPlaceholders />);
    expect(screen.getByText("IEEE (co-sponsorship requested)")).toBeInTheDocument();
    expect(screen.getByText("Indexing partner (TBA)")).toBeInTheDocument();
    expect(screen.queryByRole("img")).toBeNull();
  });
});

describe("SponsorTiers", () => {
  it("always shows Platinum, Gold and Silver in order and links to the form", () => {
    render(
      <SponsorTiers
        tiers={[{ id: 1, edition: 2027, name: "gold", benefits: "Booth\nLogo on site", priceText: "USD 100" }]}
      />,
    );
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Platinum",
      "Gold",
      "Silver",
    ]);
    const gold = screen.getByRole("heading", { name: "Gold" }).closest("li")!;
    expect(within(gold).getByText("Booth")).toBeInTheDocument();
    expect(within(gold).getByText("Logo on site")).toBeInTheDocument();
    expect(within(gold).getByText("USD 100")).toBeInTheDocument();
    expect(screen.getAllByText("Benefits to be announced.")).toHaveLength(2);
    expect(screen.getByRole("link", { name: "Become a sponsor" })).toHaveAttribute("href", "#contact-form");
  });
});
