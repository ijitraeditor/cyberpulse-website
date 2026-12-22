import type { CommitteeMember } from "@/db/schema";

export type CommitteeGroup = CommitteeMember["group"];
export type CommitteeGroups = Record<CommitteeGroup, CommitteeMember[]>;

/** In page order. */
export const COMMITTEE_GROUPS = [
  "general_chair",
  "publication_chair",
  "tpc_chair",
  "program_committee",
  "organizing",
  "advisory",
] as const;

export const COMMITTEE_HEADINGS: Record<CommitteeGroup, string> = {
  general_chair: "General Chairs",
  publication_chair: "Publication Chair",
  tpc_chair: "TPC Chair",
  program_committee: "Program Committee Members",
  organizing: "Organizing Committee",
  advisory: "International Advisory Board",
};

/** Keeps the incoming order within each group. */
export function groupMembers(members: CommitteeMember[]): CommitteeGroups {
  const groups = Object.fromEntries(COMMITTEE_GROUPS.map((g) => [g, []])) as unknown as CommitteeGroups;
  for (const m of members) groups[m.group].push(m);
  return groups;
}

/** Name used for seats not yet filled; shown with a photo placeholder. */
export const PLACEHOLDER_NAME = "To be announced";

export function isPlaceholder(name: string): boolean {
  return name.trim().toLowerCase() === PLACEHOLDER_NAME.toLowerCase();
}

type SeedMember = Pick<CommitteeMember, "group" | "name" | "title" | "affiliation" | "country">;

/** Committee loaded by the seed when the edition has no members yet. */
export const COMMITTEE_SEED: SeedMember[] = [
  {
    group: "general_chair",
    name: "Prasanna Ranjith Christodoss",
    title: "General Chair",
    affiliation: "Messiah University, PA",
    country: "USA",
  },
  {
    group: "publication_chair",
    name: "Bishwajeet Pandey",
    title: "Publication Chair",
    affiliation: "GL Bajaj Institute of Technology and Management, Greater Noida",
    country: "India",
  },
  {
    group: "tpc_chair",
    name: "Tanvir Habib Sardar",
    title: "TPC Chair",
    affiliation: "Dayanand Sagar University, Bangalore",
    country: "India",
  },
  ...Array.from({ length: 10 }, (): SeedMember => ({
    group: "program_committee",
    name: PLACEHOLDER_NAME,
    title: "Program Committee Member",
    affiliation: "Affiliation to be announced",
    country: "",
  })),
];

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
