// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sendMailSpy, createTransport } = vi.hoisted(() => {
  const sendMailSpy = vi.fn();
  return { sendMailSpy, createTransport: vi.fn<(options: unknown) => unknown>(() => ({ sendMail: sendMailSpy })) };
});
vi.mock("nodemailer", () => ({ default: { createTransport } }));

import { sendMail } from "@/lib/email";

const mail = { to: "org@example.test", subject: "Hi", text: "Body" };

describe("sendMail", () => {
  beforeEach(() => {
    sendMailSpy.mockReset().mockResolvedValue({});
    createTransport.mockClear();
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("only logs under test", async () => {
    vi.stubEnv("SMTP_HOST", "smtp.example.test");
    await sendMail(mail);
    expect(createTransport).not.toHaveBeenCalled();
    expect(console.info).toHaveBeenCalled();
  });

  it("only logs when SMTP_HOST is unset", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SMTP_HOST", "");
    await sendMail(mail);
    expect(createTransport).not.toHaveBeenCalled();
  });

  it("sends through SMTP when configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SMTP_HOST", "smtp.example.test");
    vi.stubEnv("SMTP_PORT", "465");
    vi.stubEnv("SMTP_USER", "user");
    vi.stubEnv("SMTP_PASS", "secret");
    vi.stubEnv("MAIL_FROM", "site@example.test");
    await sendMail(mail);
    expect(createTransport).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "smtp.example.test",
        port: 465,
        secure: true,
        auth: { user: "user", pass: "secret" },
      }),
    );
    expect(sendMailSpy).toHaveBeenCalledWith({ from: "site@example.test", ...mail });
  });

  it("never throws when SMTP fails", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SMTP_HOST", "smtp.example.test");
    sendMailSpy.mockRejectedValue(new Error("down"));
    await expect(sendMail(mail)).resolves.toBeUndefined();
    expect(console.error).toHaveBeenCalled();
  });
});
