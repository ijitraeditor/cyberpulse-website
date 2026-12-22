import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

import { Hero } from "@/components/site/Hero";
import type { Settings } from "@/db/schema";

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

describe("Hero", () => {
  it("shows Dates TBA and no countdown when dates are null", () => {
    mockMatchMedia(false);
    render(<Hero settings={base} />);
    expect(screen.getByText(/July 2027 · Dates TBA/)).toBeInTheDocument();
    expect(screen.queryByText("days")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Submit Paper" })).toHaveAttribute("href", "/submission");
    expect(screen.getByRole("link", { name: /Register Now/ })).toHaveAttribute("href", "/registration");
  });

  it("takes the venue line from settings", () => {
    mockMatchMedia(false);
    render(<Hero settings={{ ...base, locationLine: "Some Hall · Harrisburg, PA" }} />);
    expect(
      screen.getByText("// July 2027 · Dates TBA · Some Hall · Harrisburg, PA · Hybrid"),
    ).toBeInTheDocument();
  });

  it("renders four labelled countdown units when dates are set", () => {
    mockMatchMedia(false);
    render(
      <Hero
        settings={{
          ...base,
          conferenceStartsAt: new Date("2099-07-14T13:00:00Z"),
          conferenceEndsAt: new Date("2099-07-16T21:00:00Z"),
        }}
      />,
    );
    for (const l of ["days", "hrs", "min", "sec"]) expect(screen.getByText(l)).toBeInTheDocument();
    expect(screen.getByText("Conference begins July 14, 2099")).toBeInTheDocument();
  });

  it("animates the pulse line normally", () => {
    mockMatchMedia(false);
    const { container } = render(<Hero settings={base} />);
    expect(container.querySelector("svg path")).toHaveClass("pulse-draw");
  });

  it("uses a normalized dash length that is independent of element width", () => {
    mockMatchMedia(false);
    const { container } = render(<Hero settings={base} />);
    const path = container.querySelector("svg path");
    expect(path).toHaveAttribute("pathLength", "1");
    expect(path).not.toHaveAttribute("vector-effect");
  });

  it("keeps the pulse line static under reduced motion", () => {
    mockMatchMedia(true);
    const { container } = render(<Hero settings={base} />);
    expect(container.querySelector("svg path")).not.toHaveClass("pulse-draw");
  });
});
