export type NavLeaf = { label: string; href: string };
export type NavGroup = { label: string; children: NavLeaf[] };
export type NavItem = NavLeaf | NavGroup;

export const NAV_ITEMS: NavItem[] = [
  { label: "About", href: "/about" },
  { label: "Call for Papers", href: "/call-for-papers" },
  {
    label: "Program",
    children: [
      { label: "Keynotes", href: "/keynotes" },
      { label: "Schedule", href: "/program" },
    ],
  },
  { label: "Committees", href: "/committees" },
  { label: "Venue", href: "/venue" },
  { label: "Contact", href: "/contact" },
];

export const CTA: NavLeaf = { label: "Register", href: "/registration" };

export function isGroup(item: NavItem): item is NavGroup {
  return "children" in item;
}

export function flattenNav(items: NavItem[]): NavLeaf[] {
  return items.flatMap((i) => (isGroup(i) ? i.children : [i]));
}
