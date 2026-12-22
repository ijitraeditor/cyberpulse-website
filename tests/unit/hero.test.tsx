import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

import { Hero } from "@/components/site/Hero";
import type { ImportantDate, Settings } from "@/db/schema";
import { CONFERENCE_NAME, TAGLINE } from "@/lib/brand";
import { findPaperDeadline } from "@/lib/dates";

const base = {
  id: 1,
  edition: 2027,
  conferenceStartsAt: null,
  conferenceEndsAt: null,
  locationLine: "Messiah University, Mechanicsburg, PA",
  submissionUrl: null,
  contactEmail: "",
  ieeeStatusText: "",
  updatedAt: new Date(),
} as unknown as Settings;

function mockMatchMedia(matches: boolean) {
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches, media: q, addEventListener() {}, removeEventListener() {},
    addListener() {}, removeListener() {}, onchange: null, dispatchEvent: () => false,
  }));
}

afterEach(() => vi.unstubAllGlobals());

const photo = { src: "/images/stock/audience.jpg", alt: "Audience", isPlaceholder: false };
const deadline: ImportantDate = {
  id: 1, edition: 2027, label: "Paper submission", date: "2027-03-15", extended: false, sortOrder: 0,
};
const hero = (settings: Settings = base, d: ImportantDate | null = deadline) =>
  render(<Hero settings={settings} photo={photo} deadline={d ?? undefined} />);
const fact = (label: string) => screen.getByText(label, { selector: "dt" }).nextElementSibling;

describe("Hero", () => {
  it("leads with the conference title, name and tagline", () => {
    mockMatchMedia(false);
    hero();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("CyberPulse 2027");
    expect(screen.getByText(CONFERENCE_NAME, { exact: false })).toBeInTheDocument();
    expect(screen.getByText(TAGLINE, { exact: false })).toBeInTheDocument();
  });

  it("covers the width with a tinted, decorative photo", () => {
    mockMatchMedia(false);
    const { container } = hero();
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("alt", "");
    expect(img).toHaveClass("object-cover");
    expect(container.querySelector("[data-hero-tint]")).not.toBeNull();
  });

  it("links to submission and registration", () => {
    mockMatchMedia(false);
    hero();
    expect(screen.getByRole("link", { name: "Submit a paper" })).toHaveAttribute("href", "/submission");
    expect(screen.getByRole("link", { name: "Registration opens April 2027" })).toHaveAttribute("href", "/registration");
  });

  it("lists the key facts", () => {
    mockMatchMedia(false);
    hero({ ...base, locationLine: "Some Hall · Harrisburg, PA" });
    expect([...document.querySelectorAll("dt")].map((d) => d.textContent)).toEqual([
      "Venue", "Dates", "Paper submission", "Format",
    ]);
    expect(fact("Venue")).toHaveTextContent("Some Hall · Harrisburg, PA");
    expect(fact("Dates")).toHaveTextContent("July 2027 · Dates TBA");
    expect(fact("Paper submission")).toHaveTextContent("Mar 15, 2027");
    expect(fact("Format")).toHaveTextContent("In person + remote");
  });

  it("says to be announced without a paper deadline, and shows no countdown without dates", () => {
    mockMatchMedia(false);
    hero(base, null);
    expect(fact("Paper submission")).toHaveTextContent("To be announced");
    expect(screen.queryByText("days")).not.toBeInTheDocument();
    expect(document.body.textContent).not.toContain("undefined");
  });

  it("renders four labelled countdown units when dates are set", () => {
    mockMatchMedia(false);
    hero({
      ...base,
      conferenceStartsAt: new Date("2099-07-14T13:00:00Z"),
      conferenceEndsAt: new Date("2099-07-16T21:00:00Z"),
    });
    for (const l of ["days", "hrs", "min", "sec"]) expect(screen.getByText(l)).toBeInTheDocument();
    expect(screen.getByText("Conference begins July 14, 2099")).toBeInTheDocument();
    expect(fact("Dates")).toHaveTextContent("July 14–16, 2099");
  });

  it("animates the pulse line normally", () => {
    mockMatchMedia(false);
    const { container } = hero();
    expect(container.querySelector("svg path")).toHaveClass("pulse-draw");
  });

  it("uses a normalized dash length that is independent of element width", () => {
    mockMatchMedia(false);
    const { container } = hero();
    const path = container.querySelector("svg path");
    expect(path).toHaveAttribute("pathLength", "1");
    expect(path).not.toHaveAttribute("vector-effect");
  });

  it("keeps the pulse line static under reduced motion", () => {
    mockMatchMedia(true);
    const { container } = hero();
    expect(container.querySelector("svg path")).not.toHaveClass("pulse-draw");
  });
});

describe("findPaperDeadline", () => {
  it("finds the date labelled Paper submission, if any", () => {
    expect(findPaperDeadline([{ ...deadline, label: "Paper submission (extended)" }])?.date).toBe("2027-03-15");
    expect(findPaperDeadline([{ ...deadline, label: "Early Bird ends" }])).toBeUndefined();
  });
  it("uses the extended deadline when the original is kept too", () => {
    const original = { ...deadline, id: 1, label: "Paper submission", date: "2027-03-15" };
    const extended = { ...deadline, id: 2, label: "Paper submission (extended)", date: "2027-03-29", extended: true };
    expect(findPaperDeadline([original, extended])?.date).toBe("2027-03-29");
    expect(findPaperDeadline([extended, original])?.date).toBe("2027-03-29");
  });
});
