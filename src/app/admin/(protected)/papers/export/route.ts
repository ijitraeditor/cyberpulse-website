import { connection } from "next/server";
import { listPapersWithCoverage } from "@/db/queries/papers";
import { getCurrentUser } from "@/lib/auth-guard";
import { toCsv } from "@/lib/csv";

export async function GET(request: Request) {
  await connection();
  const user = await getCurrentUser();
  if (user?.role !== "admin") return new Response("Forbidden", { status: 403 });
  const notCovered = new URL(request.url).searchParams.get("notCovered") === "1";
  const rows = await listPapersWithCoverage({ notCovered });
  const csv = toCsv([
    ["Paper ID", "Title", "Authors", "Author emails", "Track", "Covered by"],
    ...rows.map((p) => [p.paperId, p.title, p.authors, p.authorEmails, p.track, p.coveredBy]),
  ]);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="accepted-papers${notCovered ? "-not-covered" : ""}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
