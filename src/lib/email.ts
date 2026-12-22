import nodemailer from "nodemailer";

export type Mail = { to: string; subject: string; text: string; html?: string; replyTo?: string };

/**
 * Sends through the SMTP_* environment variables. Under test, or without
 * SMTP_HOST, it logs instead. It never throws: callers have already saved
 * whatever the mail is about, so a delivery failure is only logged.
 */
export async function sendMail(mail: Mail): Promise<void> {
  const host = process.env.SMTP_HOST;
  if (process.env.NODE_ENV === "test" || !host) {
    console.info(`[email not sent] to=${mail.to} subject=${mail.subject}`);
    return;
  }
  try {
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const transport = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: user ? { user, pass: process.env.SMTP_PASS ?? "" } : undefined,
      // A visitor is waiting on this request.
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 15_000,
    });
    await transport.sendMail({ from: process.env.MAIL_FROM || user, ...mail });
  } catch (error) {
    console.error("Could not send email", mail.subject, error);
  }
}
