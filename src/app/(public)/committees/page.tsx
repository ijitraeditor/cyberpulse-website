import type { Metadata } from "next";
import { Suspense } from "react";
import { CommitteeGrid } from "@/components/site/CommitteeGrid";
import { listCommitteeByGroup } from "@/db/queries/committee";

export const metadata: Metadata = {
  title: "Committees · CyberPulse 2027",
  description: "The chairs, organizing committee and international advisory board of CyberPulse 2027.",
};

async function Committee() {
  return <CommitteeGrid groups={await listCommitteeByGroup()} />;
}

export default function CommitteesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12">
      <h1 className="font-heading text-3xl font-bold text-navy">Committees</h1>
      <Suspense fallback={null}>
        <Committee />
      </Suspense>
    </div>
  );
}
