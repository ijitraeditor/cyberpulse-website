import { z } from "zod";
import { COMMITTEE_GROUPS } from "@/lib/committee";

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
  })
  .refine(
    (v) =>
      !v.conferenceStartsAt ||
      !v.conferenceEndsAt ||
      new Date(v.conferenceEndsAt) >= new Date(v.conferenceStartsAt),
    { path: ["conferenceEndsAt"], message: "End must be on or after the start" },
  );

export type SettingsInput = z.infer<typeof settingsSchema>;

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
