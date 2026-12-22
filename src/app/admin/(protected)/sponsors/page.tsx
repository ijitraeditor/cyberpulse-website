import { Suspense } from "react";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";
import { DataTable } from "@/components/admin/DataTable";
import { listSponsorsUncached, listSponsorTiersUncached } from "@/db/queries/sponsors";
import { requireRole } from "@/lib/auth-guard";
import { SPONSOR_TIERS, TIER_LABELS } from "@/lib/sponsors";
import { deleteSponsor } from "./actions";
import { EditSponsor } from "./EditSponsor";
import { SponsorForm } from "./SponsorForm";
import { TierForm } from "./TierForm";

export const metadata = { title: "Sponsors · CyberPulse admin" };

async function SponsorsEditor() {
  await requireRole("admin", "editor");
  const [sponsors, tiers] = await Promise.all([listSponsorsUncached(), listSponsorTiersUncached()]);
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Sponsors</h1>
      <div className="mt-4 rounded-xl border bg-white p-4">
        <DataTable
          caption="Sponsors by tier, in display order"
          rows={sponsors}
          rowKey={(s) => s.id}
          empty="No sponsors yet."
          columns={[
            { header: "Name", cell: (s) => s.name, className: "whitespace-normal" },
            { header: "Tier", cell: (s) => TIER_LABELS[s.tier] },
            { header: "Order", cell: (s) => s.sortOrder },
          ]}
          actions={(s) => (
            <>
              <EditSponsor sponsor={s} />
              <ConfirmDelete itemName={s.name} action={deleteSponsor.bind(null, s.id)} />
            </>
          )}
        />
      </div>
      <section aria-labelledby="add-sponsor" className="mt-8 max-w-xl">
        <h2 id="add-sponsor" className="mb-4 font-heading text-lg font-semibold text-navy">
          Add a sponsor
        </h2>
        <SponsorForm />
      </section>
      <section aria-labelledby="tiers" className="mt-8">
        <h2 id="tiers" className="mb-4 font-heading text-lg font-semibold text-navy">
          Sponsorship tiers
        </h2>
        <div className="grid gap-4 lg:grid-cols-3">
          {SPONSOR_TIERS.map((name) => {
            const tier = tiers.find((t) => t.name === name);
            return (
              <TierForm key={name} name={name} benefits={tier?.benefits ?? ""} priceText={tier?.priceText ?? ""} />
            );
          })}
        </div>
      </section>
    </>
  );
}

export default function SponsorsPage() {
  return (
    <Suspense fallback={null}>
      <SponsorsEditor />
    </Suspense>
  );
}
