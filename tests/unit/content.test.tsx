import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { CfpBand } from "@/components/site/CfpBand";
import { ComingSoonView } from "@/components/site/ComingSoonView";
import { CfpContent } from "@/content/cfp";
import { SubmissionContent } from "@/content/submission";
import { VenueContent } from "@/content/venue";
import type { ImportantDate } from "@/db/schema";

const date = (id: number, label: string, day: string): ImportantDate => ({
  id,
  edition: 2027,
  label,
  date: day,
  extended: false,
  sortOrder: id,
});

const IEEE_TEMPLATES = "https://www.ieee.org/conferences/publishing/templates.html";

describe("CfpBand", () => {
  it("shows the paper submission deadline", () => {
    render(<CfpBand dates={[date(1, "Acceptance", "2027-04-30"), date(2, "Paper submission", "2027-03-15")]} />);
    expect(screen.getByRole("heading", { name: "Call for Papers is open" })).toBeInTheDocument();
    expect(screen.getByText("Mar 15, 2027")).toBeInTheDocument();
  });

  it("falls back when there is no submission date", () => {
    const { container } = render(<CfpBand dates={[]} />);
    expect(screen.getByText(/Submission deadline to be announced/)).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/NaN|undefined/);
  });
});

describe("ComingSoon", () => {
  it("has one h1, the opening date and a CFP link", () => {
    render(<ComingSoonView title="Registration" opens="April 2027" intro="Register to attend." crumb="registration" />);
    expect(screen.getByRole("heading", { level: 1, name: "Registration" })).toBeInTheDocument();
    expect(screen.getByText(/Opening April 2027/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Read the Call for Papers" })).toHaveAttribute(
      "href",
      "/call-for-papers",
    );
  });
});

describe("CfpContent", () => {
  it("states the page limit and the extra-page option", () => {
    render(<CfpContent ieeeStatusText="IEEE technical co-sponsorship requested" dates={[]} />);
    expect(screen.getByText(/up to 6 pages/i)).toBeInTheDocument();
    expect(screen.getByText(/up to 2 additional pages/i)).toHaveTextContent(/fee per extra page/i);
    expect(screen.queryByText(/Page limits: to be announced/)).toBeNull();
  });

  it("acknowledges Microsoft CMT, as CMT's free service requires", () => {
    render(<CfpContent ieeeStatusText="IEEE technical co-sponsorship requested" dates={[]} />);
    expect(screen.getByRole("heading", { name: "Acknowledgment" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "The Microsoft CMT service was used for managing the peer-reviewing process for this conference. This service was provided for free by Microsoft and they bore all expenses, including costs for Azure cloud services as well as for software development and support.",
      ),
    ).toBeInTheDocument();
  });

  const props = {
    ieeeStatusText: "IEEE technical co-sponsorship requested",
    dates: [date(1, "Paper submission", "2027-03-15")],
  };

  it("lists the four tracks, IEEE status, CPE wording, dates and links", () => {
    const { container } = render(<CfpContent {...props} />);
    for (const name of [
      "Applied & Trustworthy AI",
      "Cloud & Network Security",
      "Cyber-Physical Systems & IoT",
      "Industry & Practice",
    ]) {
      expect(screen.getByRole("heading", { level: 3, name })).toBeInTheDocument();
    }
    expect(container.textContent).toContain("IEEE technical co-sponsorship requested");
    expect(container.textContent).toContain("eligible for self-reported CPE credits (e.g., ISC2)");
    expect(screen.getByText("Mar 15, 2027")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Submit Paper" })).toHaveAttribute("href", "/submission");
    for (const name of [/IEEE Word template/, /IEEE LaTeX template/]) {
      expect(screen.getByRole("link", { name })).toHaveAttribute("href", IEEE_TEMPLATES);
    }
  });
});

describe("SubmissionContent", () => {
  it("shows a disabled button while the submission system is not open", () => {
    render(<SubmissionContent submissionUrl={null} />);
    expect(screen.getByRole("button", { name: "Submission system opens soon" })).toBeDisabled();
    expect(screen.queryByRole("link", { name: /Go to submission system/ })).toBeNull();
  });

  it("links to the submission system when a URL is set", () => {
    render(<SubmissionContent submissionUrl="https://submit.example.org/x" />);
    expect(screen.getByRole("link", { name: /Go to submission system/ })).toHaveAttribute(
      "href",
      "https://submit.example.org/x",
    );
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("covers anonymization of industry case studies", () => {
    const { container } = render(<SubmissionContent submissionUrl={null} />);
    for (const phrase of [/company names/i, /customer identifiers/i, /hostnames/i, /internal tool names/i, /employer clearance/i]) {
      expect(container.textContent).toMatch(phrase);
    }
    const steps = screen.getByRole("list", { name: "Submission steps" });
    expect(steps.tagName).toBe("OL");
    expect(within(steps).getAllByRole("listitem").length).toBeGreaterThan(2);
  });
});

describe("VenueContent", () => {
  it("covers travel and visa information", () => {
    const { container } = render(<VenueContent dates={[date(1, "Visa letter requests", "2027-05-15")]} />);
    for (const phrase of [/MDT/, /PHL/, /BWI/, /Amtrak/, /Parking/, /April 2027/, /May 15, 2027/, /presenting remotely/]) {
      expect(container.textContent).toMatch(phrase);
    }
    expect(screen.getByRole("link", { name: /Open in Google Maps/ })).toHaveAttribute(
      "href",
      expect.stringContaining("google.com/maps"),
    );
    expect(container.querySelector("iframe")).toBeNull();
  });

  it("takes the visa deadline from the important dates", () => {
    const { container } = render(<VenueContent dates={[date(1, "Visa letter requests (extended)", "2027-06-01")]} />);
    expect(container.textContent).toMatch(/are due June 1, 2027\./);
    expect(container.textContent).not.toMatch(/May 15/);
  });

  it("leaves the deadline out when there is no visa date", () => {
    const { container } = render(<VenueContent dates={[date(1, "Paper submission", "2027-03-15")]} />);
    expect(container.textContent).toMatch(/requests open with registration in April 2027\./);
    expect(container.textContent).not.toMatch(/are due|March|undefined|NaN/);
    expect(container.textContent).toMatch(/presenting remotely/);
  });
});
