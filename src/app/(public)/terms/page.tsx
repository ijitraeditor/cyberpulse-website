import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";
import { link, p } from "@/content/styles";

export const metadata: Metadata = {
  title: "Terms · CyberPulse 2027",
  description: "Terms of use for the CyberPulse 2027 conference website.",
};

export default function TermsPage() {
  return (
    <PageShell title="Terms of use">
      {/* ORGANIZER: review: placeholder until the organizer supplies the text. */}
      <p className={p}>The terms of use are being prepared and will be published here.</p>
      <p className={p}>
        Questions? Use the{" "}
        <Link href="/contact" className={link}>
          contact form
        </Link>
        .
      </p>
    </PageShell>
  );
}
