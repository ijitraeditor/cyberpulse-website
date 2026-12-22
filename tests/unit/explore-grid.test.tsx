import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

import { ExploreGrid } from "@/components/site/ExploreGrid";
import { Timeline } from "@/components/site/Timeline";
import type { ImportantDate } from "@/db/schema";
import { DEFAULT_PHOTOS, PHOTO_SLOTS, type PhotoSlot } from "@/lib/photos";

const photos = (venuePlaceholder = true) =>
  Object.fromEntries(
    PHOTO_SLOTS.map((s) => [s, { ...DEFAULT_PHOTOS[s], isPlaceholder: s === "venue" && venuePlaceholder }]),
  ) as Record<PhotoSlot, { src: string; alt: string; isPlaceholder: boolean }>;
const deadline: ImportantDate = {
  id: 1, edition: 2027, label: "Paper submission", date: "2027-03-15", extended: false, sortOrder: 0,
};

describe("ExploreGrid", () => {
  it("links to each section page in order with a status line", () => {
    render(<ExploreGrid photos={photos()} deadline={deadline} locationLine="Messiah University · Mechanicsburg, PA" />);
    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "/call-for-papers", "/committees", "/keynotes", "/venue", "/program", "/registration",
    ]);
    const names = ["Call for Papers", "Committees", "Keynotes", "Venue", "Program", "Registration"];
    links.forEach((l, i) => expect(l).toHaveAccessibleName(new RegExp(`^${names[i]}`)));
    for (const text of [
      "Deadline Mar 15, 2027",
      "Chairs and program committee",
      "Speakers announced April 2027",
      "Messiah University · Mechanicsburg, PA",
      "Full schedule coming in 2027",
      "Opens April 2027, in person or remote",
    ]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it("labels the stock venue photo as a placeholder until one is uploaded", () => {
    const { rerender } = render(<ExploreGrid photos={photos(true)} deadline={deadline} locationLine="X" />);
    const venue = screen.getByRole("link", { name: /^Venue/ });
    expect(within(venue).getByText("Placeholder photo")).toBeInTheDocument();
    rerender(<ExploreGrid photos={photos(false)} deadline={deadline} locationLine="X" />);
    expect(screen.queryByText("Placeholder photo")).toBeNull();
  });

  it("counts announced keynote speakers once there are any", () => {
    const { rerender } = render(<ExploreGrid photos={photos()} deadline={deadline} locationLine="X" keynoteCount={1} />);
    expect(screen.getByText("1 keynote speaker announced")).toBeInTheDocument();
    rerender(<ExploreGrid photos={photos()} deadline={deadline} locationLine="X" keynoteCount={3} />);
    expect(screen.getByText("3 keynote speakers announced")).toBeInTheDocument();
  });

  it("says the deadline is to be announced when there is none", () => {
    const { container } = render(<ExploreGrid photos={photos()} deadline={undefined} locationLine="X" />);
    expect(screen.getByText("Deadline to be announced")).toBeInTheDocument();
    expect(container.textContent).not.toContain("undefined");
  });
});

describe("Timeline conference item", () => {
  const items = [{ ...deadline, status: "next" as const }];
  it("ends the rail with the conference", () => {
    render(<Timeline items={items} conference="July 14–16, 2027" />);
    const last = screen.getAllByRole("listitem").at(-1)!;
    expect(last).toHaveTextContent("Conference");
    expect(last).toHaveTextContent("July 14–16, 2027");
  });
  it("has no conference item unless asked", () => {
    render(<Timeline items={items} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
  });
});
