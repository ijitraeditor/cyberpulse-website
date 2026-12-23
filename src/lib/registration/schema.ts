import { z } from "zod";
import { CATEGORIES, MAX_EXTRA_PAGES, MODES } from "@/lib/pricing";

const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optional = (max: number) => z.preprocess(blankToUndefined, z.string().trim().max(max).optional());

export const registrationSchema = z
  .object({
    fullName: z.string({ error: "Enter your full name" }).trim().min(2, "Enter your full name").max(160),
    email: z.string({ error: "Enter a valid email address" }).trim().toLowerCase().email("Enter a valid email address").max(255),
    affiliation: z.string({ error: "Enter your affiliation or organization" }).trim().min(2, "Enter your affiliation or organization").max(255),
    jobTitle: optional(160),
    country: z.string({ error: "Enter your country" }).trim().min(2, "Enter your country").max(120),
    phone: optional(40),
    category: z.enum(CATEGORIES, { error: "Choose a registration category" }),
    mode: z.enum(MODES, { error: "Choose in person or virtual" }),
    ieeeMemberNo: optional(40),
    studentInstitution: optional(255),
    studentId: optional(80),
    papers: z
      .array(
        z.object({
          paperId: z.string().trim().min(1, "Enter the paper ID").max(40),
          extraPages: z.number().int().min(0).max(MAX_EXTRA_PAGES, `At most ${MAX_EXTRA_PAGES} extra pages`),
        }),
      )
      .max(10, "At most 10 papers per registration")
      .default([]),
    dietary: optional(500),
    accessibility: optional(500),
    needsVisa: z.boolean().default(false),
    consent: z.literal(true, { error: "Please accept the privacy policy and terms" }),
  })
  .superRefine((v, ctx) => {
    const ieee = v.category === "academic_ieee" || v.category === "industry_ieee";
    if (ieee && !v.ieeeMemberNo) {
      ctx.addIssue({ code: "custom", path: ["ieeeMemberNo"], message: "Enter your IEEE member number" });
    }
    if (v.category === "student") {
      if (!v.studentInstitution) ctx.addIssue({ code: "custom", path: ["studentInstitution"], message: "Enter your institution" });
      if (!v.studentId) ctx.addIssue({ code: "custom", path: ["studentId"], message: "Enter your student ID" });
    }
    if (v.category === "listener" && v.papers.length > 0) {
      ctx.addIssue({ code: "custom", path: ["papers"], message: "Listeners cannot add papers" });
    }
    const ids = v.papers.map((p) => p.paperId.toLowerCase());
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({ code: "custom", path: ["papers"], message: "Each paper can be added once" });
    }
  })
  .transform((v) => {
    const ieee = v.category === "academic_ieee" || v.category === "industry_ieee";
    const student = v.category === "student";
    const inPerson = v.mode === "in_person";
    return {
      ...v,
      ieeeMemberNo: ieee ? v.ieeeMemberNo : undefined,
      studentInstitution: student ? v.studentInstitution : undefined,
      studentId: student ? v.studentId : undefined,
      dietary: inPerson ? v.dietary : undefined,
      accessibility: inPerson ? v.accessibility : undefined,
    };
  });

export type RegistrationInput = z.input<typeof registrationSchema>;
export type RegistrationData = z.output<typeof registrationSchema>;
