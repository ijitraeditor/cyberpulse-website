import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

import { OnThisPage } from "@/components/site/OnThisPage";
import { PageShell } from "@/components/site/PageShell";
import { AboutContent, ABOUT_TOC } from "@/content/about";
import { CfpContent, CFP_TOC } from "@/content/cfp";
import { PrivacyContent, PRIVACY_TOC } from "@/content/privacy";
import { SubmissionContent, SUBMISSION_TOC } from "@/content/submission";
import { TermsContent, TERMS_TOC } from "@/content/terms";
import { VenueContent, VENUE_TOC } from "@/content/venue";
import { tocItems } from "@/lib/toc";

const photo = { src: "/images/stock/audience.jpg", alt: "Audience", isPlaceholder: false };

describe("PageShell", () => {
  it("has one h1, a breadcrumb home link and chips", () => {
    render(
      <PageShell title="Call for Papers" intro="Share your research." crumb="call-for-papers" photo={photo} chips={["4 tracks", "IEEE template"]}>
        <h2>Body</h2>
      </PageShell>,
    );
    expect(screen.getAllByRole("heading", { level: 1 }).map((h) => h.textContent)).toEqual(["Call for Papers"]);
    const crumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(crumbs).toHaveTextContent("home / call-for-papers");
    expect(screen.getByRole("link", { name: "home" })).toHaveAttribute("href", "/");
    expect(screen.getByText("Share your research.")).toBeInTheDocument();
    expect(screen.getByText("4 tracks")).toBeInTheDocument();
    expect(document.querySelector("img")).not.toBeNull();
    expect(screen.queryByText("Placeholder photo")).toBeNull();
  });

  it("labels a placeholder photo and renders without one", () => {
    const { rerender } = render(
      <PageShell title="Venue" intro="x" crumb="venue" photo={{ ...photo, isPlaceholder: true }}>
        <p>b</p>
      </PageShell>,
    );
    expect(screen.getByText("Placeholder photo")).toBeInTheDocument();
    rerender(<PageShell title="Terms" intro="x" crumb="terms"><p>b</p></PageShell>);
    expect(document.querySelector("img")).toBeNull();
  });

  it("adds an On this page menu only when given a table of contents", () => {
    const { rerender } = render(
      <PageShell title="About" intro="x" crumb="about" toc={tocItems(["Mission", "Scope"])}>
        <p>b</p>
      </PageShell>,
    );
    const nav = screen.getAllByRole("navigation", { name: "On this page" })[0];
    expect([...nav.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual(["#mission", "#scope"]);
    rerender(<PageShell title="About" intro="x" crumb="about"><p>b</p></PageShell>);
    expect(screen.queryByRole("navigation", { name: "On this page" })).toBeNull();
  });
});

describe("OnThisPage", () => {
  it("moves focus to the section heading", async () => {
    render(
      <>
        <OnThisPage items={tocItems(["Mission"])} />
        <h2 id="mission" tabIndex={-1}>Mission</h2>
      </>,
    );
    await userEvent.setup().click(screen.getAllByRole("link", { name: "Mission" })[0]);
    expect(screen.getByRole("heading", { name: "Mission" })).toHaveFocus();
  });
});

describe("content tables of contents", () => {
  const cases: [string, React.ReactNode, string[]][] = [
    ["about", <AboutContent key="a" />, ABOUT_TOC],
    ["cfp", <CfpContent key="c" ieeeStatusText="IEEE technical co-sponsorship requested" dates={[]} />, CFP_TOC],
    ["submission", <SubmissionContent key="s" submissionUrl={null} />, SUBMISSION_TOC],
    ["venue", <VenueContent key="v" />, VENUE_TOC],
    ["privacy", <PrivacyContent key="p" />, PRIVACY_TOC],
    ["terms", <TermsContent key="t" />, TERMS_TOC],
  ];
  it.each(cases)("%s: every entry points at a focusable h2", (_name, node, labels) => {
    render(<>{node}</>);
    expect(labels.length).toBeGreaterThan(1);
    for (const { id, label } of tocItems(labels)) {
      const h = document.getElementById(id);
      expect(h?.tagName, label).toBe("H2");
      expect(h).toHaveAttribute("tabindex", "-1");
      expect(h).toHaveTextContent(label);
    }
  });
});
