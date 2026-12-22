import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CommitteeGrid } from "@/components/site/CommitteeGrid";
import type { CommitteeMember } from "@/db/schema";
import type { CommitteeGroups } from "@/lib/committee";

const member = (over: Partial<CommitteeMember> = {}): CommitteeMember => ({
  id: 1,
  edition: 2027,
  group: "advisory",
  name: "Dr. Grace Brewster Hopper",
  title: "Rear Admiral",
  affiliation: "US Navy",
  country: "United States",
  photoPath: null,
  photoAlt: null,
  sortOrder: 0,
  ...over,
});
const groups = (over: Partial<CommitteeGroups> = {}): CommitteeGroups => ({
  general_chair: [],
  publication_chair: [],
  tpc_chair: [],
  program_committee: [],
  organizing: [],
  advisory: [],
  ...over,
});
const headings = () => screen.queryAllByRole("heading", { level: 2 }).map((h) => h.textContent);

describe("CommitteeGrid", () => {
  it("renders only the headings of groups that have members", () => {
    render(<CommitteeGrid groups={groups({ advisory: [member()] })} />);
    expect(headings()).toEqual(["International Advisory Board"]);
    expect(screen.queryByText(/coming soon/i)).toBeNull();
  });

  it("orders the sections", () => {
    render(
      <CommitteeGrid
        groups={groups({
          advisory: [member({ id: 4 })],
          organizing: [member({ id: 3 })],
          program_committee: [member({ id: 6 })],
          tpc_chair: [member({ id: 2 })],
          publication_chair: [member({ id: 5 })],
          general_chair: [member({ id: 1 })],
        })}
      />,
    );
    expect(headings()).toEqual([
      "General Chairs",
      "Publication Chair",
      "TPC Chair",
      "Program Committee Members",
      "Organizing Committee",
      "International Advisory Board",
    ]);
  });

  it("says announcements are coming when there is nobody", () => {
    render(<CommitteeGrid groups={groups()} />);
    expect(screen.getByText("Committee announcements coming soon.")).toBeInTheDocument();
    expect(headings()).toEqual([]);
  });

  it("shows the details, with decorative initials when there is no photo", () => {
    render(<CommitteeGrid groups={groups({ advisory: [member()] })} />);
    expect(screen.getByRole("heading", { level: 3, name: "Dr. Grace Brewster Hopper" })).toBeInTheDocument();
    for (const text of ["Rear Admiral", "US Navy", "United States"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    expect(screen.getByText("GH")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("img")).toBeNull();
  });

  it("shows the photo with its alt text", () => {
    render(
      <CommitteeGrid
        groups={groups({ advisory: [member({ photoPath: "/uploads/committee/a.png", photoAlt: "Grace in uniform" })] })}
      />,
    );
    expect(screen.getByRole("img", { name: "Grace in uniform" })).toHaveAttribute("src", "/uploads/committee/a.png");
    expect(screen.queryByText("GH")).toBeNull();
  });

  it("frames a portrait photo as a rounded rectangle cropped from the top, so the face shows", () => {
    render(
      <CommitteeGrid
        groups={groups({ advisory: [member({ photoPath: "/uploads/committee/a.png", photoAlt: "Grace in uniform" })] })}
      />,
    );
    const img = screen.getByRole("img", { name: "Grace in uniform" });
    expect(img).toHaveClass("aspect-[4/5]", "object-cover", "object-[50%_20%]", "rounded-lg");
    expect(img).not.toHaveClass("rounded-full");
  });

  it("shows a photo placeholder for unfilled seats and hides an empty country", () => {
    render(
      <CommitteeGrid
        groups={groups({
          program_committee: [
            member({ group: "program_committee", name: "To be announced", country: "" }),
          ],
        })}
      />,
    );
    expect(screen.getByTestId("photo-placeholder")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByText("TB")).toBeNull();
    expect(screen.getByRole("listitem").querySelectorAll("p")).toHaveLength(2);
  });

  it("puts small groups side by side and gives large groups the full width", () => {
    const pc = Array.from({ length: 5 }, (_, i) =>
      member({ id: 10 + i, group: "program_committee", name: "To be announced" }),
    );
    render(<CommitteeGrid groups={groups({ advisory: [member()], program_committee: pc })} />);
    const section = (name: RegExp) => screen.getByRole("heading", { level: 2, name }).closest("section")!;
    expect(section(/Advisory/i)).toHaveClass("col-span-1");
    expect(section(/Program Committee/i)).toHaveClass("col-span-full");
  });
});
