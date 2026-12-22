import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/site/PageShell";
import { link, p } from "@/content/styles";

export const metadata: Metadata = {
  title: "Privacy · CyberPulse 2027",
  description: "How CyberPulse 2027 and its organizer handle personal information.",
};

export default function PrivacyPage() {
  return (
    <PageShell title="Privacy policy">
      {/* ORGANIZER: review: placeholder until the organizer supplies the text. */}
      <p className={p}>The privacy policy is being prepared and will be published here.</p>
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
