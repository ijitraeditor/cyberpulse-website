import { connection } from "next/server";
import { listVisaRequests } from "@/db/queries/visa";
import { getCurrentUser } from "@/lib/auth-guard";
import { toCsv } from "@/lib/csv";
import { utcToNyWall } from "@/lib/time";

export async function GET() {
  await connection();
  const user = await getCurrentUser();
  if (user?.role !== "admin") return new Response("Forbidden", { status: 403 });
  const rows = await listVisaRequests();
  const csv = toCsv([
    ["Reg no", "Full name", "Email", "Passport name", "Nationality", "Passport number", "Date of birth", "Paper", "Embassy", "Status", "Requested at"],
    ...rows.map((r) => [
      r.regNo, r.fullName, r.email, r.passportName, r.nationality, r.passportNumber, r.dateOfBirth, r.paperRef,
      r.embassy, r.status === "letter_sent" ? "Letter sent" : "Requested", utcToNyWall(r.createdAt).replace("T", " "),
    ]),
  ]);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="visa-requests.csv"',
      "Cache-Control": "no-store",
    },
  });
}
