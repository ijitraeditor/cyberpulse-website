import { describe, expect, it } from "vitest";
import { registrationSchema } from "@/lib/registration/schema";

const base = {
  fullName: "Grace Hopper",
  email: "grace@example.test",
  affiliation: "Navy",
  country: "USA",
  category: "academic",
  mode: "in_person",
  papers: [],
  needsVisa: false,
  consent: true,
};

const issues = (input: object) => {
  const r = registrationSchema.safeParse(input);
  return r.success ? [] : r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
};

describe("registrationSchema", () => {
  it("accepts a minimal registration", () => {
    expect(issues(base)).toEqual([]);
  });

  it("refuses papers for a listener", () => {
    expect(issues({ ...base, category: "listener", papers: [{ paperId: "1", extraPages: 0 }] })).toContain(
      "papers: Listeners cannot add papers",
    );
  });

  it("needs an IEEE member number for IEEE categories", () => {
    expect(issues({ ...base, category: "industry_ieee" })).toContain("ieeeMemberNo: Enter your IEEE member number");
    expect(issues({ ...base, category: "industry_ieee", ieeeMemberNo: "  " })).toContain(
      "ieeeMemberNo: Enter your IEEE member number",
    );
    expect(issues({ ...base, category: "industry_ieee", ieeeMemberNo: "9001" })).toEqual([]);
  });

  it("needs an institution and student ID for students", () => {
    expect(issues({ ...base, category: "student" })).toEqual(
      expect.arrayContaining(["studentInstitution: Enter your institution", "studentId: Enter your student ID"]),
    );
  });

  it("refuses the same paper twice and more than 2 extra pages", () => {
    expect(
      issues({ ...base, papers: [{ paperId: "P1", extraPages: 0 }, { paperId: " P1 ", extraPages: 1 }] }),
    ).toContain("papers: Each paper can be added once");
    expect(issues({ ...base, papers: [{ paperId: "P1", extraPages: 3 }] }).length).toBeGreaterThan(0);
  });

  it("needs consent", () => {
    expect(issues({ ...base, consent: false })).toContain("consent: Please accept the privacy policy and terms");
  });

  it("drops dietary and accessibility needs for virtual attendance", () => {
    const r = registrationSchema.parse({ ...base, mode: "virtual", dietary: "Vegan", accessibility: "Ramp" });
    expect(r.dietary).toBeUndefined();
    expect(r.accessibility).toBeUndefined();
    const p = registrationSchema.parse({ ...base, dietary: "Vegan" });
    expect(p.dietary).toBe("Vegan");
  });

  it("drops IEEE and student fields that do not apply", () => {
    const r = registrationSchema.parse({ ...base, ieeeMemberNo: "1", studentId: "S" });
    expect(r.ieeeMemberNo).toBeUndefined();
    expect(r.studentId).toBeUndefined();
  });
});
