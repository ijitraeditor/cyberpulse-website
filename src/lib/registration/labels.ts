import type { RegistrationStatus } from "@/db/schema";

export const STATUS_LABELS: Record<RegistrationStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  paid_offline: "Paid offline",
  partially_refunded: "Partly refunded",
  refunded: "Refunded",
  cancelled: "Cancelled",
};
