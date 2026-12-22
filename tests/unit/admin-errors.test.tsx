import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

const authMock = vi.fn();
vi.mock("@/auth", () => ({ auth: () => authMock() }));
const findUserById = vi.fn();
vi.mock("@/db/queries/users", () => ({ findUserById: (id: number) => findUserById(id) }));
// The guard rejects before anything touches the database.
vi.mock("@/db", () => ({ db: {} }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT:${url}`);
  },
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { saveMember } from "@/app/admin/(protected)/committee/actions";
import { saveDate } from "@/app/admin/(protected)/dates/actions";
import AdminError from "@/app/admin/(protected)/error";
import MessagesPage from "@/app/admin/(protected)/messages/page";
import { saveSettings } from "@/app/admin/(protected)/settings/actions";
import SettingsPage from "@/app/admin/(protected)/settings/page";
import { saveSponsor, saveTierAction } from "@/app/admin/(protected)/sponsors/actions";
import { createUserAction, resetPasswordAction } from "@/app/admin/(protected)/users/actions";
import UsersPage from "@/app/admin/(protected)/users/page";

const EXPIRED = {
  ok: false,
  errors: { form: ["Your session expired. Sign in again in a new tab, then save."] },
};
const FORBIDDEN = { ok: false, errors: { form: ["You don't have permission to do that."] } };

const signedOut = () => authMock.mockResolvedValue(null);
const editor = () => {
  authMock.mockResolvedValue({ user: { id: "2" } });
  findUserById.mockResolvedValue({ id: 2, name: "Ed", email: "e@x.org", role: "editor" });
};

beforeEach(() => {
  authMock.mockReset();
  findUserById.mockReset();
});

const form = () => new FormData();
const adapters: [string, () => Promise<unknown>][] = [
  ["saveSettings", () => saveSettings(null, form())],
  ["saveDate", () => saveDate(null, null, form())],
  ["saveMember", () => saveMember(null, null, form())],
  ["saveSponsor", () => saveSponsor(null, null, form())],
  ["saveTierAction", () => saveTierAction("gold", null, form())],
  ["createUserAction", () => createUserAction(null, form())],
  ["resetPasswordAction", () => resetPasswordAction(1, null, form())],
];

describe("form action adapters", () => {
  it.each(adapters)("%s returns a form error when the session has expired", async (_name, run) => {
    signedOut();
    await expect(run()).resolves.toEqual(EXPIRED);
  });

  it.each([adapters[0], adapters[5], adapters[6]])("%s tells an editor it is not allowed", async (_name, run) => {
    editor();
    await expect(run()).resolves.toEqual(FORBIDDEN);
  });
});

/** Renders the async component inside the page's Suspense boundary. */
const body = (page: () => React.ReactElement) => {
  const child = (page().props as { children: React.ReactElement }).children;
  return (child.type as () => Promise<unknown>)();
};

describe.each([
  ["settings", SettingsPage],
  ["users", UsersPage],
  ["messages", MessagesPage],
])("admin-only %s page", (_name, page) => {
  it("sends an editor to the dashboard", async () => {
    editor();
    await expect(body(page)).rejects.toThrow(/^REDIRECT:\/admin$/);
  });

  it("sends a signed-out visitor to the login page", async () => {
    signedOut();
    await expect(body(page)).rejects.toThrow("REDIRECT:/admin/login");
  });
});

describe("admin error boundary", () => {
  it("explains, links to sign-in and retries", async () => {
    const retry = vi.fn();
    render(<AdminError error={new Error("boom")} retry={retry} />);
    expect(screen.getByRole("heading", { name: "Something went wrong" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "sign in again" })).toHaveAttribute("href", "/admin/login");
    await userEvent.setup().click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalled();
  });
});
