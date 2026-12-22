import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { PrivacyContent } from "@/content/privacy";
import { TermsContent } from "@/content/terms";

const h2s = () => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);

describe("PrivacyContent", () => {
  it("names Futuregen as the organizer responsible for the data", () => {
    const { container } = render(<PrivacyContent />);
    expect(container.textContent).toContain("Futuregen Research Foundation");
    expect(container.textContent).not.toMatch(/hosted by Messiah/i);
  });

  it("covers what is collected, cookies, retention and rights", () => {
    render(<PrivacyContent />);
    expect(h2s()).toEqual(
      expect.arrayContaining([
        "Who we are",
        "What we collect",
        "Cookies",
        "How long we keep it",
        "Your rights",
        "Contact",
      ]),
    );
  });

  it("states there is no tracking or advertising cookie", () => {
    const { container } = render(<PrivacyContent />);
    expect(container.textContent).toMatch(/no analytics, advertising or tracking cookies/i);
  });

  it("links to the contact form", () => {
    render(<PrivacyContent />);
    expect(screen.getAllByRole("link", { name: /contact form/i })[0]).toHaveAttribute(
      "href",
      "/contact",
    );
  });
});

describe("TermsContent", () => {
  it("names the organizer and keeps Messiah as venue only", () => {
    const { container } = render(<TermsContent />);
    expect(container.textContent).toContain("Futuregen Research Foundation");
    expect(container.textContent).not.toMatch(/hosted by Messiah/i);
  });

  it("covers use, accuracy, programme changes, liability and governing law", () => {
    render(<TermsContent />);
    expect(h2s()).toEqual(
      expect.arrayContaining([
        "Using this website",
        "Accuracy and changes",
        "Intellectual property",
        "Limitation of liability",
        "Governing law",
      ]),
    );
  });

  it("links to the privacy policy", () => {
    render(<TermsContent />);
    expect(screen.getByRole("link", { name: /privacy policy/i })).toHaveAttribute("href", "/privacy");
  });
});
