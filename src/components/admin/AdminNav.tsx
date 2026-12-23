import Link from "next/link";
import { signOut } from "@/auth";
import { Button } from "@/components/ui/button";

type Item = { href: string; label: string; adminOnly?: boolean };

export const NAV_ITEMS: Item[] = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/dates", label: "Dates" },
  { href: "/admin/committee", label: "Committee" },
  { href: "/admin/keynotes", label: "Keynotes" },
  { href: "/admin/sponsors", label: "Sponsors" },
  { href: "/admin/photos", label: "Photos" },
  { href: "/admin/messages", label: "Messages", adminOnly: true },
  { href: "/admin/registrations", label: "Registrations", adminOnly: true },
  { href: "/admin/papers", label: "Papers", adminOnly: true },
  { href: "/admin/visa", label: "Visa letters", adminOnly: true },
  { href: "/admin/users", label: "Users", adminOnly: true },
  { href: "/admin/settings", label: "Settings", adminOnly: true },
];

export function visibleNavItems(role: "admin" | "editor"): Item[] {
  return NAV_ITEMS.filter((i) => !i.adminOnly || role === "admin");
}

export function AdminNav({
  role,
  name,
}: {
  role: "admin" | "editor";
  name: string;
}) {
  return (
    <nav
      aria-label="Admin"
      className="flex flex-col gap-4 bg-navy p-4 text-white md:min-h-screen md:w-56"
    >
      <p className="font-heading text-lg font-semibold">CyberPulse admin</p>
      <ul className="flex flex-wrap gap-1 md:flex-col">
        {visibleNavItems(role).map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              className="block rounded-md px-3 py-2 text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-auto space-y-2 text-sm">
        <p className="text-white/80">
          {name} ({role})
        </p>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/admin/login" });
          }}
        >
          <Button type="submit" variant="secondary" size="sm">
            Sign out
          </Button>
        </form>
      </div>
    </nav>
  );
}
