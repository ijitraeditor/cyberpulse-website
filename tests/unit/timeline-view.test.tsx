import "@testing-library/jest-dom/vitest";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Timeline } from "@/components/site/Timeline";

const base = { edition: 2027, extended: false, sortOrder: 0 };
const items = [
  { ...base, id: 1, label: "Paper submission", date: "2027-03-15", status: "past" as const },
  { ...base, id: 2, label: "Acceptance", date: "2027-04-30", status: "next" as const, extended: true },
  { ...base, id: 3, label: "Camera-ready", date: "2027-05-31", status: "upcoming" as const },
];

describe("Timeline", () => {
  it("is an ordered list that states each status in text", () => {
    render(<Timeline items={items} />);
    const list = screen.getByRole("list");
    expect(list.tagName).toBe("OL");
    const [past, next, upcoming] = within(list).getAllByRole("listitem");
    expect(past).toHaveTextContent("Completed");
    expect(next).toHaveTextContent("Next deadline");
    expect(next).toHaveTextContent("Extended");
    expect(next).toHaveAttribute("aria-current", "step");
    expect(upcoming).toHaveTextContent("Upcoming");
    expect(past).not.toHaveTextContent("Extended");
  });

  it("shows the calendar date without a timezone shift", () => {
    render(<Timeline items={items} />);
    expect(screen.getByText("Mar 15, 2027")).toHaveAttribute("datetime", "2027-03-15");
  });

  it("animates the pulse dot only when motion is allowed", () => {
    const { container } = render(<Timeline items={items} />);
    const animated = container.querySelectorAll('[class*="animate-"]');
    expect(animated).toHaveLength(1);
    expect(animated[0].getAttribute("class")).toContain("motion-safe:animate-");
  });

  it("states no status when status is unknown, and renders nothing with no dates", () => {
    const { container, rerender } = render(<Timeline items={items.map((d) => ({ ...d, status: undefined }))} />);
    expect(container).not.toHaveTextContent(/Completed|Next deadline|Upcoming/);
    rerender(<Timeline items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
