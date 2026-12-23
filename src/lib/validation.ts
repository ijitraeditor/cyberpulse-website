import { z } from "zod";
import { COMMITTEE_GROUPS } from "@/lib/committee";
import { CATEGORIES, type Category } from "@/lib/pricing";
import { SPONSOR_TIERS } from "@/lib/sponsors";

const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);

export const settingsSchema = z
  .object({
    conferenceStartsAt: z.preprocess(blankToNull, z.iso.datetime().nullable().optional()),
    conferenceEndsAt: z.preprocess(blankToNull, z.iso.datetime().nullable().optional()),
    locationLine: z.string().trim().min(1, "Location is required").max(255),
    submissionUrl: z.preprocess(
      blankToNull,
      z
        .url({ protocol: /^https$/, error: "Must be a valid https:// URL" })
        .max(500)
        .nullable()
        .optional(),
    ),
    contactEmail: z.string().trim().email("Enter a valid email address").max(255),
    ieeeStatusText: z.string().trim().min(1, "IEEE status text is required").max(255),
    payeeLegalName: z.preprocess(blankToNull, z.string().trim().max(255).nullable().optional()),
    payeeAddress: z.preprocess(blankToNull, z.string().trim().max(1000).nullable().optional()),
    payeeTaxIds: z.preprocess(blankToNull, z.string().trim().max(255).nullable().optional()),
    bankTransferDetails: z.preprocess(blankToNull, z.string().trim().max(2000).nullable().optional()),
  })
  .refine(
    (v) =>
      !v.conferenceStartsAt ||
      !v.conferenceEndsAt ||
      new Date(v.conferenceEndsAt) >= new Date(v.conferenceStartsAt),
    { path: ["conferenceEndsAt"], message: "End must be on or after the start" },
  );

export type SettingsInput = z.infer<typeof settingsSchema>;

const wholeDollars = z.preprocess(
  (v) => (typeof v === "string" && v.trim() !== "" ? Number(v) : v),
  z
    .number({ error: "Enter a whole dollar amount" })
    .int("Enter a whole dollar amount")
    .min(0, "Enter a whole dollar amount")
    .max(100000, "Enter a whole dollar amount"),
);
const pricePair = z.object({ early: wholeDollars, regular: wholeDollars });

/** Admin → Settings → Registration fees. Dollars in; dates are ISO strings (already UTC). */
export const pricingSchema = z
  .object({
    prices: z.object(Object.fromEntries(CATEGORIES.map((c) => [c, pricePair])) as Record<Category, typeof pricePair>),
    virtualDiscount: wholeDollars,
    extraPaperFee: wholeDollars,
    extraPageFee: wholeDollars,
    opensAt: z.iso.datetime({ error: "Enter a valid date and time" }),
    earlyBirdEndsAt: z.iso.datetime({ error: "Enter a valid date and time" }),
    closesAt: z.iso.datetime({ error: "Enter a valid date and time" }),
    inPersonClosed: z.boolean(),
    registrationClosed: z.boolean(),
  })
  .refine((v) => new Date(v.opensAt) < new Date(v.closesAt), {
    path: ["closesAt"],
    message: "Registration must open before it closes",
  })
  .refine(
    (v) => new Date(v.earlyBirdEndsAt) >= new Date(v.opensAt) && new Date(v.earlyBirdEndsAt) <= new Date(v.closesAt),
    { path: ["earlyBirdEndsAt"], message: "Early Bird must end between opening and closing" },
  );

export type PricingInput = z.infer<typeof pricingSchema>;

export const importantDateSchema = z.object({
  label: z.string().trim().min(1, "Label is required").max(160, "Use 160 characters or fewer"),
  // MySQL DATE starts at year 1000.
  date: z.iso
    .date("Enter a valid date")
    .refine((d) => d >= "1000-01-01", "Enter a valid date"),
  extended: z.boolean(),
});

export type ImportantDateInput = z.infer<typeof importantDateSchema>;

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max, `Use ${max} characters or fewer`);

export const committeeGroupSchema = z.enum(COMMITTEE_GROUPS, { error: "Choose a group" });

export const committeeMemberSchema = z.object({
  group: committeeGroupSchema,
  name: requiredText("Name", 160),
  title: requiredText("Title", 160),
  affiliation: requiredText("Affiliation", 255),
  country: requiredText("Country", 120),
  // Required only with a photo; the action checks that.
  photoAlt: z.string().trim().max(255, "Use 255 characters or fewer"),
});

const optionalText = (max: number) => z.string().trim().max(max, `Use ${max} characters or fewer`);

export const keynoteSchema = z.object({
  name: requiredText("Name", 160),
  affiliation: requiredText("Affiliation", 255),
  talkTitle: requiredText("Talk title", 255),
  bio: optionalText(3000),
  abstract: optionalText(3000),
  // Required only with a photo; the action checks that.
  photoAlt: optionalText(255),
});

/** Field name -> messages, the shape admin and public forms display. */
export function fieldErrors(error: z.ZodError): Record<string, string[]> {
  const errors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    (errors[String(issue.path[0] ?? "form")] ??= []).push(issue.message);
  }
  return errors;
}

export const sponsorTierNameSchema = z.enum(SPONSOR_TIERS, { error: "Choose a tier" });

export const sponsorSchema = z.object({
  tier: sponsorTierNameSchema,
  name: requiredText("Name", 160),
  url: z.preprocess(
    blankToNull,
    z
      .url({ protocol: /^https?$/, error: "Must be a valid http:// or https:// URL" })
      .max(500, "Use 500 characters or fewer")
      .nullable(),
  ),
  // Blank means "after the others in this tier".
  sortOrder: z.preprocess(
    blankToNull,
    z.coerce
      .number<string>()
      .int("Enter a whole number")
      .min(0, "Enter 0 or more")
      .max(9999, "Enter 9999 or less")
      .nullable(),
  ),
  // Required with a logo; the action checks that.
  logoAlt: z.string().trim().max(255, "Use 255 characters or fewer"),
});

// Textareas submit CRLF line breaks; count and store them as one character.
const lineBreaks = (v: unknown) => (typeof v === "string" ? v.replace(/\r\n?/g, "\n") : v);
// Single-line values end up in email headers.
const oneLine = (v: unknown) => (typeof v === "string" ? v.replace(/[\r\n]+/g, " ") : v);

export const sponsorTierSchema = z.object({
  benefits: z.preprocess(lineBreaks, requiredText("Benefits", 2000)),
  priceText: z.preprocess(blankToNull, z.string().trim().max(120, "Use 120 characters or fewer").nullable()),
});

export const contactSchema = z.object({
  name: z.preprocess(oneLine, requiredText("Name", 120)),
  email: z.string().trim().max(255, "Use 255 characters or fewer").email("Enter a valid email address"),
  subject: z.preprocess(oneLine, requiredText("Subject", 200)),
  message: z.preprocess(
    lineBreaks,
    z
      .string()
      .trim()
      .min(10, "Message must be at least 10 characters")
      .max(5000, "Use 5000 characters or fewer"),
  ),
});

export const userRoleSchema = z.enum(["admin", "editor"], { error: "Choose a role" });

// Not trimmed: spaces are part of a password. bcrypt ignores anything past 72 bytes.
export const passwordSchema = z
  .string()
  .min(12, "Password must be at least 12 characters")
  .refine((p) => new TextEncoder().encode(p).length <= 72, "Password is too long; use 72 characters or fewer");

export const newUserSchema = z.object({
  name: requiredText("Name", 120),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(255, "Use 255 characters or fewer")
    .email("Enter a valid email address"),
  role: userRoleSchema,
  password: passwordSchema,
});

const isPastDate = (v: string) => {
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v && d.getTime() < Date.now() && v >= "1900-01-01";
};

export const visaRequestSchema = z.object({
  passportName: z.string().trim().min(2, "Enter your name as it appears in your passport").max(160),
  nationality: z.string().trim().min(2, "Enter your nationality").max(120),
  passportNumber: z.string().trim().min(3, "Enter your passport number").max(40),
  dateOfBirth: z.string().trim().refine(isPastDate, "Enter your date of birth"),
  paperRef: z.preprocess(blankToNull, z.string().trim().max(255).nullable()),
  embassy: z.string().trim().min(2, "Enter the US embassy or consulate where you will apply").max(255),
});
