import Link from "next/link";
import { button, p } from "@/content/styles";
import type { ResolvedPhoto } from "@/db/queries/photos";
import { PageShell } from "./PageShell";

export type ComingSoonProps = { title: string; opens: string; intro: string; crumb: string };

export function ComingSoonView({ title, opens, intro, crumb, photo }: ComingSoonProps & { photo?: ResolvedPhoto }) {
  return (
    <PageShell title={title} intro={intro} crumb={crumb} photo={photo} chips={[`opens ${opens}`]}>
      <div className="flex flex-col gap-4 rounded-2xl bg-paper p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-heading text-xl font-semibold text-navy">Opening {opens}.</p>
          <p className={`${p} mt-1`}>In the meantime, paper authors can start with the Call for Papers.</p>
        </div>
        <Link href="/call-for-papers" className={`${button} shrink-0`}>
          Read the Call for Papers
        </Link>
      </div>
    </PageShell>
  );
}
