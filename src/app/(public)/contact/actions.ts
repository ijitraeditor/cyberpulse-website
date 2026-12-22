"use server";

import { headers } from "next/headers";
import { db } from "@/db";
import { contactMessages } from "@/db/schema";
import { clientIp } from "@/lib/client-ip";
import { sendMail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";
import { contactSchema, fieldErrors } from "@/lib/validation";

export type ContactResult =
  | { ok: true }
  | { ok: false; errors?: Record<string, string[]>; message?: string };
export type ContactFormState = ContactResult | null;

const LIMIT = 5;
const WINDOW_MS = 10 * 60 * 1000;

/** Public: anyone may call this, so everything about the input is untrusted. */
export async function submitContact(formData: FormData): Promise<ContactResult> {
  const text = (name: string) => String(formData.get(name) ?? "");
  // Honeypot: people never see this field. Bots get a success and nothing happens.
  if (text("company_website") !== "") return { ok: true };

  const parsed = contactSchema.safeParse({
    name: text("name"),
    email: text("email"),
    subject: text("subject"),
    message: text("message"),
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };

  // Only messages that would be stored count, so fixing a typo costs nothing.
  if (!rateLimit(`contact:${clientIp(await headers())}`, LIMIT, WINDOW_MS).allowed) {
    return { ok: false, message: "Too many messages. Please try again in a few minutes." };
  }

  const { name, email, subject, message } = parsed.data;
  try {
    // createdAt is set here so it round-trips as UTC whatever the server's time zone.
    await db.insert(contactMessages).values({ ...parsed.data, createdAt: new Date() });
  } catch (error) {
    console.error("Could not store contact message", error);
    return { ok: false, message: "Your message could not be sent. Please try again later." };
  }

  const to = process.env.ORGANIZER_NOTIFY_EMAIL;
  try {
    if (to) {
      await sendMail({
        to,
        // Validated by contactSchema, which rejects line breaks in an address.
        replyTo: email,
        subject: `Contact form: ${subject}`,
        text: `From: ${name} <${email}>\nSubject: ${subject}\n\n${message}`,
      });
    } else {
      console.warn("ORGANIZER_NOTIFY_EMAIL is not set; the message is only in the admin inbox.");
    }
  } catch (error) {
    console.error("Could not notify the organizer", error);
  }
  return { ok: true };
}

/** useActionState adapter. */
export async function contactAction(_prev: ContactFormState, formData: FormData): Promise<ContactFormState> {
  return submitContact(formData);
}
