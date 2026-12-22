import type { CommitteeMember } from "@/db/schema";

export type CommitteeGroup = CommitteeMember["group"];
export type CommitteeGroups = Record<CommitteeGroup, CommitteeMember[]>;

/** In page order. */
export const COMMITTEE_GROUPS = ["general_chair", "tpc_chair", "organizing", "advisory"] as const;

export const COMMITTEE_HEADINGS: Record<CommitteeGroup, string> = {
  general_chair: "General Chair",
  tpc_chair: "Technical Program Chairs",
  organizing: "Organizing Committee",
  advisory: "International Advisory Board",
};

/** Keeps the incoming order within each group. */
export function groupMembers(members: CommitteeMember[]): CommitteeGroups {
  const groups: CommitteeGroups = { general_chair: [], tpc_chair: [], organizing: [], advisory: [] };
  for (const m of members) groups[m.group].push(m);
  return groups;
}

const HONORIFIC = /^(dr|prof|professor|mr|mrs|ms|mx|sir|rev)\.?$/i;

/** First letters of the first and last names, ignoring honorifics. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  const named = words.filter((w) => !HONORIFIC.test(w));
  const used = named.length > 0 ? named : words;
  const first = Array.from(used[0])[0] ?? "";
  const last = used.length > 1 ? (Array.from(used[used.length - 1])[0] ?? "") : "";
  return (first + last).toUpperCase();
}
