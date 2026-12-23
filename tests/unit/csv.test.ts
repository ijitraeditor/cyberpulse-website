import { describe, expect, it } from "vitest";
import { mapCmtRows, parseCsv, toCsv } from "@/lib/csv";

describe("parseCsv", () => {
  it("handles a BOM, CRLF and quoted commas, quotes and newlines", () => {
    const text = '\uFEFFPaper ID,Title\r\n1,"Attacks, ""quoted""\nline"\r\n';
    expect(parseCsv(text)).toEqual([
      ["Paper ID", "Title"],
      ["1", 'Attacks, "quoted"\nline'],
    ]);
  });

  it("keeps empty cells and a last line without a newline", () => {
    expect(parseCsv("a,,c\nd,e,")).toEqual([
      ["a", "", "c"],
      ["d", "e", ""],
    ]);
  });
});

describe("toCsv", () => {
  it("quotes commas and neutralises spreadsheet formulas", () => {
    const out = toCsv([
      ["Name", "Formula"],
      ["Smith, Jo", "=SUM(A1)"],
      [null, 12],
    ]);
    expect(out).toBe('Name,Formula\r\n"Smith, Jo",\'=SUM(A1)\r\n,12\r\n');
  });

  it("round-trips through parseCsv", () => {
    const rows = [["a\nb", 'say "hi"', "-1"]];
    expect(parseCsv(toCsv(rows))).toEqual([["a\nb", 'say "hi"', "'-1"]]);
  });
});

describe("mapCmtRows", () => {
  it("matches headers in any case, keeps the last duplicate and skips blank titles", () => {
    const result = mapCmtRows([
      ["PAPER ID", "Paper Title", "Authors", "Track Name"],
      ["12", "First title", "A. One", "AI Security"],
      ["12", "Revised title", "A. One; B. Two", "AI Security"],
      ["13", "  ", "C. Three", ""],
    ]);
    expect(result.papers).toEqual([
      { paperId: "12", title: "Revised title", authors: "A. One; B. Two", authorEmails: "", track: "AI Security" },
    ]);
    expect(result.skipped).toEqual([{ line: 4, reason: "Missing title" }]);
  });

  it("needs Paper ID and Title columns", () => {
    expect(() => mapCmtRows([["Authors"], ["x"]])).toThrow("The file needs Paper ID and Title columns");
  });
});
