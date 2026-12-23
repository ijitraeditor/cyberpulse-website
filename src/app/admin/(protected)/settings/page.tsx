import { Suspense } from "react";
import { getPricingConfigUncached } from "@/db/queries/pricing";
import { getSettingsStrict } from "@/db/queries/settings";
import { CATEGORIES } from "@/lib/pricing";
import { requirePageRole } from "@/lib/require-page-role";
import { utcToNyWall } from "@/lib/time";
import { PricingForm, type PricingDefaults } from "./PricingForm";
import { SettingsForm } from "./SettingsForm";

async function SettingsEditor() {
  await requirePageRole("admin");
  const [s, p] = await Promise.all([getSettingsStrict(), getPricingConfigUncached()]);
  const dollars = (cents: number) => cents / 100;
  const pricing: PricingDefaults = {
    prices: Object.fromEntries(
      CATEGORIES.map((c) => [c, { early: dollars(p.prices[c].early), regular: dollars(p.prices[c].regular) }]),
    ) as PricingDefaults["prices"],
    virtualDiscount: dollars(p.virtualDiscountCents),
    extraPaperFee: dollars(p.extraPaperFeeCents),
    extraPageFee: dollars(p.extraPageFeeCents),
    opensAt: utcToNyWall(p.opensAt),
    earlyBirdEndsAt: utcToNyWall(p.earlyBirdEndsAt),
    closesAt: utcToNyWall(p.closesAt),
    inPersonClosed: p.inPersonClosed,
    registrationClosed: p.registrationClosed,
  };
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold text-navy">Settings</h1>
      <div className="mt-6">
        <SettingsForm
          defaults={{
            conferenceStartsAt: utcToNyWall(s.conferenceStartsAt),
            conferenceEndsAt: utcToNyWall(s.conferenceEndsAt),
            locationLine: s.locationLine,
            submissionUrl: s.submissionUrl ?? "",
            contactEmail: s.contactEmail,
            ieeeStatusText: s.ieeeStatusText,
            payeeLegalName: s.payeeLegalName ?? "",
            payeeAddress: s.payeeAddress ?? "",
            payeeTaxIds: s.payeeTaxIds ?? "",
            bankTransferDetails: s.bankTransferDetails ?? "",
          }}
        />
      </div>
      <section aria-labelledby="registration-fees" className="mt-12">
        <h2 id="registration-fees" className="font-heading text-xl font-semibold text-navy">
          Registration fees
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
          Changes appear on the public Registration page as soon as you save. Registrations already started keep
          the price they were given.
        </p>
        <div className="mt-4">
          <PricingForm defaults={pricing} />
        </div>
      </section>
    </>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsEditor />
    </Suspense>
  );
}
