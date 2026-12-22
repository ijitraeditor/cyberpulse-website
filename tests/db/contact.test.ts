import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { resetRateLimits } from "@/lib/rate-limit";
import { resetDb } from "./helpers";

const { sendMail, headers, requireRole, refresh } = vi.hoisted(() => ({
  sendMail: vi.fn(),
  headers: vi.fn(),
  requireRole: vi.fn(),
  refresh: vi.fn(),
}));
vi.mock("@/lib/email", () => ({ sendMail }));
vi.mock("next/headers", () => ({ headers }));
vi.mock("next/cache", () => ({ refresh }));
vi.mock("@/lib/auth-guard", () => ({ requireRole }));

import { contactAction, submitContact } from "@/app/(public)/contact/actions";
import { deleteMessage, markMessageRead } from "@/app/admin/(protected)/messages/actions";
import { listMessages } from "@/db/queries/messages";

const LIMITED = "Too many messages. Please try again in a few minutes.";

function form(overrides: Record<string, string> = {}) {
  const fd = new FormData();
  const values = {
    name: "Ada Lovelace",
    email: "ada@example.test",
    subject: "A question",
    message: "Is remote presentation possible?",
    company_website: "",
    ...overrides,
  };
  for (const [k, v] of Object.entries(values)) fd.set(k, v);
  return fd;
}

const rows = () => db.select().from(contactMessages).orderBy(contactMessages.id);
const from = (ip: string) => headers.mockResolvedValue(new Headers({ "x-forwarded-for": ip }));

beforeEach(async () => {
  await resetDb();
  resetRateLimits();
  sendMail.mockReset().mockResolvedValue(undefined);
  requireRole.mockReset().mockResolvedValue({ id: "1", name: "A", email: "a@x.org", role: "admin" });
  refresh.mockReset();
  from("203.0.113.7");
  vi.stubEnv("ORGANIZER_NOTIFY_EMAIL", "organizer@example.test");
});

describe("submitContact", () => {
  it("stores one message and emails the organizer once", async () => {
    expect(await submitContact(form())).toEqual({ ok: true });
    expect(await rows()).toMatchObject([
      { name: "Ada Lovelace", email: "ada@example.test", subject: "A question", readAt: null },
    ]);
    expect(sendMail).toHaveBeenCalledTimes(1);
    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "organizer@example.test",
        replyTo: "ada@example.test",
        text: expect.stringContaining("ada@example.test"),
      }),
    );
  });

  it("rejects an email that would inject a header", async () => {
    const result = await submitContact(form({ email: "ada@example.test\r\nBcc: x@evil.test" }));
    expect(result.ok).toBe(false);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("pretends to succeed for a filled honeypot, storing and sending nothing", async () => {
    expect(await submitContact(form({ company_website: "https://spam.example" }))).toEqual({ ok: true });
    expect(await rows()).toEqual([]);
    expect(sendMail).not.toHaveBeenCalled();
  });

  it("refuses the 6th message from one IP, but not another IP", async () => {
    for (let i = 0; i < 5; i++) expect(await submitContact(form())).toEqual({ ok: true });
    expect(await submitContact(form())).toEqual({ ok: false, message: LIMITED });
    expect(await rows()).toHaveLength(5);
    expect(sendMail).toHaveBeenCalledTimes(5);
    from("203.0.113.8");
    expect(await submitContact(form())).toEqual({ ok: true });
  });

  it("returns field errors and does not count them against the limit", async () => {
    const bad = await submitContact(form({ email: "not-an-email" }));
    expect(bad).toMatchObject({ ok: false, errors: { email: [expect.any(String)] } });
    for (const [field, value] of [
      ["name", "  "],
      ["name", "x".repeat(121)],
      ["subject", ""],
      ["subject", "x".repeat(201)],
      ["message", "too short"],
      ["message", "x".repeat(5001)],
    ]) {
      const res = await submitContact(form({ [field]: value }));
      expect(res).toMatchObject({ ok: false, errors: { [field]: [expect.any(String)] } });
    }
    expect(await rows()).toEqual([]);
    expect(sendMail).not.toHaveBeenCalled();
    expect(await submitContact(form())).toEqual({ ok: true });
  });

  it("counts a textarea line break as one character and strips breaks from the subject", async () => {
    const message = "a\r\n".repeat(2500);
    expect(await submitContact(form({ message, subject: "Hi\r\nBcc: x@example.test" }))).toEqual({ ok: true });
    expect((await rows())[0].subject).toBe("Hi Bcc: x@example.test");
    expect((await rows())[0].message).not.toContain("\r");
  });

  it("still succeeds when the email fails after the message is stored", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    sendMail.mockRejectedValue(new Error("SMTP down"));
    expect(await submitContact(form())).toEqual({ ok: true });
    expect(await rows()).toHaveLength(1);
    expect(console.error).toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  it("works through the useActionState adapter", async () => {
    expect(await contactAction(null, form())).toEqual({ ok: true });
  });
});

describe("messages admin", () => {
  it("lists newest first, marks read once and deletes", async () => {
    await submitContact(form({ subject: "first" }));
    await submitContact(form({ subject: "second" }));
    const [second, first] = await listMessages();
    expect([second.subject, first.subject]).toEqual(["second", "first"]);
    expect(Math.abs(second.createdAt.getTime() - Date.now())).toBeLessThan(60_000);

    await markMessageRead(first.id);
    expect(requireRole).toHaveBeenLastCalledWith("admin");
    const readAt = (await rows())[0].readAt;
    expect(readAt).toBeInstanceOf(Date);
    await markMessageRead(first.id);
    expect((await rows())[0].readAt).toEqual(readAt);
    expect(refresh).toHaveBeenCalled();

    expect(await deleteMessage(first.id)).toEqual({ ok: true });
    expect(await rows()).toHaveLength(1);
    expect((await deleteMessage(first.id)).ok).toBe(false);
  });

  it("changes nothing without the admin role", async () => {
    await submitContact(form());
    const [{ id }] = await rows();
    requireRole.mockRejectedValue(new Error("FORBIDDEN"));
    await expect(markMessageRead(id)).rejects.toThrow("FORBIDDEN");
    await expect(deleteMessage(id)).rejects.toThrow("FORBIDDEN");
    expect(await rows()).toMatchObject([{ readAt: null }]);
  });
});
