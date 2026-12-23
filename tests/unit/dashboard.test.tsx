import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  requireRole: vi.fn(),
  countCommitteeMembers: vi.fn(),
  countSponsors: vi.fn(),
  countUnreadMessages: vi.fn(),
  listDatesUncached: vi.fn(),
  getSettingsStrict: vi.fn(),
  registrationStats: vi.fn(),
}));
vi.mock("@/lib/auth-guard", () => ({ requireRole: m.requireRole }));
vi.mock("@/db/queries/committee", () => ({ countCommitteeMembers: m.countCommitteeMembers }));
vi.mock("@/db/queries/sponsors", () => ({ countSponsors: m.countSponsors }));
vi.mock("@/db/queries/messages", () => ({ countUnreadMessages: m.countUnreadMessages }));
vi.mock("@/db/queries/dates", () => ({ listDatesUncached: m.listDatesUncached }));
vi.mock("@/db/queries/settings", () => ({ getSettingsStrict: m.getSettingsStrict }));
vi.mock("@/db/queries/registrations", () => ({ registrationStats: m.registrationStats }));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

import { Dashboard } from "@/components/admin/Dashboard";

const complete = { conferenceStartsAt: new Date("2027-07-14T13:00:00Z"), submissionUrl: "https://x.org" };
const stat = (label: string) => screen.getByRole("link", { name: label }).parentElement!;

beforeEach(() => {
  m.requireRole.mockReset().mockResolvedValue({ id: "1", role: "admin" });
  m.countCommitteeMembers.mockReset().mockResolvedValue(7);
  m.countSponsors.mockReset().mockResolvedValue(3);
  m.countUnreadMessages.mockReset().mockResolvedValue(5);
  m.getSettingsStrict.mockReset().mockResolvedValue(complete);
  m.registrationStats.mockReset().mockResolvedValue({
    byStatus: { pending: 2, paid: 4, paid_offline: 1, partially_refunded: 1, refunded: 0, cancelled: 3 },
    byCategory: {}, byMode: {}, revenueCents: 315000,
  });
  m.listDatesUncached.mockReset().mockResolvedValue([
    { id: 1, label: "Long gone", date: "2000-01-01", extended: false },
    { id: 2, label: "Paper submission", date: "2999-03-15", extended: false },
    { id: 3, label: "Later", date: "2999-04-01", extended: false },
  ]);
});

describe("Dashboard", () => {
  it("shows an admin the counts and the next date, with no warning when settings are complete", async () => {
    render(await Dashboard());
    expect(m.requireRole).toHaveBeenCalledWith("admin", "editor");
    expect(stat("Committee members")).toHaveTextContent("7");
    expect(stat("Sponsors")).toHaveTextContent("3");
    expect(stat("Unread messages")).toHaveTextContent("5");
    expect(screen.getByText("Paper submission")).toBeInTheDocument();
    expect(screen.getByText("Mar 15, 2999")).toBeInTheDocument();
    expect(screen.queryByText("Later")).toBeNull();
    expect(screen.queryByText(/Settings incomplete/)).toBeNull();
  });

  it.each([
    { conferenceStartsAt: null, submissionUrl: "https://x.org" },
    { ...complete, submissionUrl: null },
  ])("warns an admin about incomplete settings (%o)", async (settings) => {
    m.getSettingsStrict.mockResolvedValue(settings);
    render(await Dashboard());
    expect(screen.getByText(/Settings incomplete/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /settings/i })).toHaveAttribute("href", "/admin/settings");
  });

  it("shows an editor no messages or settings, and does not read them", async () => {
    m.requireRole.mockResolvedValue({ id: "2", role: "editor" });
    m.getSettingsStrict.mockResolvedValue({ conferenceStartsAt: null, submissionUrl: null });
    render(await Dashboard());
    expect(stat("Committee members")).toHaveTextContent("7");
    expect(screen.queryByText("Unread messages")).toBeNull();
    expect(screen.queryByText(/Settings incomplete/)).toBeNull();
    expect(m.countUnreadMessages).not.toHaveBeenCalled();
    expect(m.getSettingsStrict).not.toHaveBeenCalled();
  });

  it("shows an admin registration counts and net revenue", async () => {
    render(await Dashboard());
    expect(stat("Paid registrations")).toHaveTextContent("6");
    expect(stat("Pending payments")).toHaveTextContent("2");
    expect(stat("Revenue (net)")).toHaveTextContent("$3,150");
    expect(screen.getByRole("link", { name: "Pending payments" })).toHaveAttribute("href", "/admin/registrations?status=pending");
  });

  it("does not read registrations for an editor", async () => {
    m.requireRole.mockResolvedValue({ id: "2", role: "editor" });
    render(await Dashboard());
    expect(screen.queryByText("Revenue (net)")).toBeNull();
    expect(m.registrationStats).not.toHaveBeenCalled();
  });

  it("says when no date is upcoming", async () => {
    m.listDatesUncached.mockResolvedValue([]);
    render(await Dashboard());
    expect(screen.getByText("No upcoming dates.")).toBeInTheDocument();
  });
});
