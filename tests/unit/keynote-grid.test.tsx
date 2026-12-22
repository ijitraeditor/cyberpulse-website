import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KeynoteGrid } from "@/components/site/KeynoteGrid";
import type { Keynote } from "@/db/schema";

const k = (over: Partial<Keynote> = {}): Keynote => ({
  id: 1, edition: 2027, name: "Dr. Ada Lovelace", affiliation: "Analytical Engines Ltd",
  talkTitle: "Securing the thinking machine",
  startsAt: new Date("2027-07-14T14:00:00Z"), endsAt: new Date("2027-07-14T15:00:00Z"),
  bio: "Mathematician and writer.", abstract: "How engines can be trusted.",
  photoPath: "/uploads/keynotes/a.png", photoAlt: "Ada smiling", sortOrder: 0, ...over,
});

describe("KeynoteGrid", () => {
  it("shows name, affiliation, talk title and the time in Eastern and IST side by side", () => {
    render(<KeynoteGrid keynotes={[k()]} />);
    const card = screen.getByRole("listitem");
    expect(within(card).getByRole("heading", { level: 2, name: "Dr. Ada Lovelace" })).toBeInTheDocument();
    expect(card).toHaveTextContent("Analytical Engines Ltd");
    expect(card).toHaveTextContent("Securing the thinking machine");
    const times = within(card).getByRole("group", { name: "Talk time" });
    expect(times).toHaveTextContent("US Eastern");
    expect(times).toHaveTextContent("Wed, Jul 14, 2027 · 10:00 AM – 11:00 AM ET");
    expect(times).toHaveTextContent("India");
    expect(times).toHaveTextContent("Wed, Jul 14, 2027 · 7:30 PM – 8:30 PM IST");
    expect(within(card).getByRole("img", { name: "Ada smiling" })).toHaveClass("aspect-[4/5]", "object-cover");
  });

  it("puts the bio and abstract behind a disclosure, and leaves it out when there are neither", () => {
    const { rerender } = render(<KeynoteGrid keynotes={[k()]} />);
    expect(screen.getByText("About the speaker and talk")).toBeInTheDocument();
    expect(screen.getByText("How engines can be trusted.")).toBeInTheDocument();
    rerender(<KeynoteGrid keynotes={[k({ bio: null, abstract: null })]} />);
    expect(screen.queryByText("About the speaker and talk")).toBeNull();
  });

  it("says the time is to be announced, and shows initials without a photo", () => {
    render(<KeynoteGrid keynotes={[k({ startsAt: null, endsAt: null, photoPath: null, photoAlt: null })]} />);
    expect(screen.getByText("Time to be announced")).toBeInTheDocument();
    expect(screen.queryByText(/IST/)).toBeNull();
    expect(screen.getByText("AL")).toHaveAttribute("aria-hidden", "true");
  });
});
