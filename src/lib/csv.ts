/** RFC 4180 CSV: parsing CMT exports and writing admin exports. */

export function parseCsv(text: string): string[][] {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        quoted = false;
      } else {
        cell += ch;
      }
      i += 1;
      continue;
    }
    if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      if (ch === "\r" && src[i + 1] === "\n") i += 1;
    } else {
      cell += ch;
    }
    i += 1;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** A leading = + - @ or tab would run as a formula in Excel; prefix it with ' (OWASP CSV injection). */
function escapeCell(value: string | number | null): string {
  let s = value === null ? "" : String(value);
  if (/^[=+\-@\t]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: (string | number | null)[][]): string {
  return rows.map((r) => r.map(escapeCell).join(",")).join("\r\n") + "\r\n";
}

export type PaperInput = {
  paperId: string;
  title: string;
  authors: string;
  authorEmails: string;
  track: string | null;
};

const HEADERS: Record<keyof PaperInput, string[]> = {
  paperId: ["paper id", "id"],
  title: ["paper title", "title"],
  authors: ["authors", "author names"],
  authorEmails: ["author emails", "emails"],
  track: ["track name", "track", "primary subject area"],
};

/** Maps a CMT "accepted papers" export. Line numbers count the header as line 1. */
export function mapCmtRows(rows: string[][]): {
  papers: PaperInput[];
  skipped: { line: number; reason: string }[];
} {
  const [header = [], ...body] = rows;
  const names = header.map((h) => h.trim().toLowerCase());
  const col = (key: keyof PaperInput) => {
    for (const alias of HEADERS[key]) {
      const at = names.indexOf(alias);
      if (at !== -1) return at;
    }
    return -1;
  };
  const idx = Object.fromEntries(
    (Object.keys(HEADERS) as (keyof PaperInput)[]).map((k) => [k, col(k)]),
  ) as Record<keyof PaperInput, number>;
  if (idx.paperId === -1 || idx.title === -1) throw new Error("The file needs Paper ID and Title columns");

  const byId = new Map<string, PaperInput>();
  const skipped: { line: number; reason: string }[] = [];
  body.forEach((cells, i) => {
    const line = i + 2;
    if (cells.every((c) => c.trim() === "")) return;
    const get = (k: keyof PaperInput) => (idx[k] === -1 ? "" : (cells[idx[k]] ?? "").trim());
    const paperId = get("paperId");
    const title = get("title");
    if (!paperId) return void skipped.push({ line, reason: "Missing paper ID" });
    if (!title) return void skipped.push({ line, reason: "Missing title" });
    byId.delete(paperId); // the last row wins, in its own position
    byId.set(paperId, {
      paperId: paperId.slice(0, 40),
      title: title.slice(0, 500),
      authors: get("authors"),
      authorEmails: get("authorEmails"),
      track: get("track").slice(0, 255) || null,
    });
  });
  return { papers: [...byId.values()], skipped };
}
