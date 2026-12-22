import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Pillars } from "@/components/site/Pillars";
import { Reveal } from "@/components/site/Reveal";
import { SectionTitle } from "@/components/site/SectionTitle";
import { AboutContent } from "@/content/about";
import { CONFERENCE_NAME, TAGLINE } from "@/lib/brand";

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = path.join(dir, f);
    return statSync(p).isDirectory() ? sourceFiles(p) : /\.(tsx?|md)$/.test(f) ? [p] : [];
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("brand", () => {
  it("names the conference with Cloud", () => {
    expect(CONFERENCE_NAME).toBe(
      "International Conference on Cybersecurity, AI, Cloud, and Cyber-Physical Systems",
    );
    expect(TAGLINE).toBe("Where Intelligent Defense Meets Connected Systems");
  });

  it("leaves no copy of the old name in the source", () => {
    const stale = sourceFiles(path.join(process.cwd(), "src")).filter((f) =>
      readFileSync(f, "utf8").replace(/\s+/g, " ").includes("Cybersecurity, AI, and Cyber-Physical"),
    );
    expect(stale).toEqual([]);
  });

  it("uses the name on the About page", () => {
    const { container } = render(<AboutContent />);
    expect(container.textContent).toContain(CONFERENCE_NAME);
  });
});

describe("Pillars", () => {
  it("shows four pillars in order, with Cloud", () => {
    render(<Pillars />);
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Cybersecurity",
      "Applied & Trustworthy AI",
      "Cloud",
      "Cyber-Physical Systems",
    ]);
    expect(screen.getByText("Securing cloud platforms, services and the networks that connect them.")).toBeInTheDocument();
    expect(screen.getByText("Defending networks, systems and data against evolving threats.")).toBeInTheDocument();
  });
});

describe("SectionTitle", () => {
  it("renders the mono index and an h2 with the id", () => {
    render(<SectionTitle index={1} id="pillars" title="Four pillars, one conference" intro="Intro" />);
    expect(screen.getByText("/01")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("heading", { level: 2, name: "Four pillars, one conference" })).toHaveAttribute("id", "pillars");
    expect(screen.getByText("Intro")).toBeInTheDocument();
  });
});

describe("Reveal", () => {
  const media = (reduce: boolean) =>
    vi.stubGlobal("matchMedia", (q: string) => ({
      matches: reduce && q.includes("reduce"),
      media: q,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));

  it("shows content at once under reduced motion", () => {
    media(true);
    render(<Reveal><p>Hello</p></Reveal>);
    expect(screen.getByText("Hello").parentElement?.className ?? "").not.toMatch(/opacity-0/);
  });

  it("renders its content visible before it has observed anything", () => {
    media(false);
    vi.stubGlobal("IntersectionObserver", undefined);
    render(<Reveal><p>Hello</p></Reveal>);
    expect(screen.getByText("Hello").parentElement?.className ?? "").not.toMatch(/opacity-0/);
  });
});
