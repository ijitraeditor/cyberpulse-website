import { connection } from "next/server";
import { listRegistrations, parseRegistrationFilter } from "@/db/queries/registrations";
import { getCurrentUser } from "@/lib/auth-guard";
import { toCsv } from "@/lib/csv";
import { CATEGORY_LABELS, MODE_LABELS } from "@/lib/pricing";
import { utcToNyWall } from "@/lib/time";

const dollars = (cents: number) => (cents / 100).toFixed(2);

export async function GET(request: Request) {
  await connection();
  const user = await getCurrentUser();
  if (user?.role !== "admin") return new Response("Forbidden", { status: 403 });
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const rows = await listRegistrations(parseRegistrationFilter(params));
  const csv = toCsv([
    [
      "Reg no", "Status", "Payment method", "Category", "Mode", "Full name", "Email", "Affiliation", "Country",
      "IEEE member no", "Institution", "Student ID", "Paper IDs", "Extra pages", "Amount (USD)", "Refunded (USD)",
      "Paid at (New York)", "PayPal capture id", "Needs visa", "Note",
    ],
    ...rows.map((r) => [
      r.regNo, r.status, r.paymentMethod, CATEGORY_LABELS[r.category], MODE_LABELS[r.mode], r.fullName, r.email,
      r.affiliation, r.country, r.ieeeMemberNo, r.studentInstitution, r.studentId, r.paperIds.join("; "),
      r.extraPages, dollars(r.amountCents), dollars(r.refundedCents),
      r.paidAt ? utcToNyWall(r.paidAt).replace("T", " ") : "", r.paypalCaptureId, r.needsVisa ? "yes" : "", r.reviewNote,
    ]),
  ]);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="registrations.csv"',
      "Cache-Control": "no-store",
    },
  });
}
