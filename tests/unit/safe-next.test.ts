import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/safe-next";

describe("safeNext", () => {
  it("keeps same-site /admin paths", () => {
    expect(safeNext("/admin/dates?x=1")).toBe("/admin/dates?x=1");
    expect(safeNext("/admin")).toBe("/admin");
  });
  it.each(["https://evil.com", "//evil.com", "/\\evil.com", "/adminx", "/other", "", undefined, 5])(
    "rejects %s",
    (v) => expect(safeNext(v)).toBe("/admin"),
  );
});
