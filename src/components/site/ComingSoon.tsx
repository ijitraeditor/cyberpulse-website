import Link from "next/link";
import { button, p } from "@/content/styles";
import { PageShell } from "./PageShell";

export function ComingSoon({ title, opens }: { title: string; opens: string }) {
  return (
    <PageShell title={title}>
      <p className={`${p} text-lg`}>Opening {opens}.</p>
      <p className={p}>In the meantime, paper authors can start with the Call for Papers.</p>
      <p className="mt-6">
        <Link href="/call-for-papers" className={button}>
          Read the Call for Papers
        </Link>
      </p>
    </PageShell>
  );
}
