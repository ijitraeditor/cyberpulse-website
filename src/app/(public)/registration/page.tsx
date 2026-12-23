import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { FeeTable } from "@/components/site/FeeTable";
import { PageShell } from "@/components/site/PageShell";
import { getSitePhotos } from "@/db/queries/photos";
import { getPricingConfig } from "@/db/queries/pricing";
import { getSettings } from "@/db/queries/settings";
import { registrationState } from "@/lib/pricing";
import { formatEventDate } from "@/lib/time";
import { RegistrationForm } from "./RegistrationForm";

export const metadata: Metadata = {
  title: "Registration · CyberPulse 2027",
  description: "Registration fees and the registration form for CyberPulse 2027, in person or virtual.",
};

const headingClass = "font-heading text-2xl font-semibold text-navy";

/** Reads the clock per request: which price applies and whether the form is open. */
async function RegistrationBody() {
  const [config, settings] = await Promise.all([getPricingConfig(), getSettings()]);
  await io();
  const now = new Date();
  const state = registrationState(now, config);
  return (
    <>
      <FeeTable config={config} now={now} />
      <section aria-labelledby="register" className="mt-12">
        <h2 id="register" className={`${headingClass} mb-4`}>
          Register
        </h2>
        {state === "not_open" && (
          <p>
            Registration opens {formatEventDate(config.opensAt)}. Authors can prepare now: see the{" "}
            <Link href="/call-for-papers" className="font-semibold text-navy underline underline-offset-4">
              Call for Papers
            </Link>
            .
          </p>
        )}
        {state === "closed" && (
          <p>
            Registration is closed.
            {settings.contactEmail && (
              <>
                {" "}Contact us at{" "}
                <a href={`mailto:${settings.contactEmail}`} className="font-semibold text-navy underline underline-offset-4">
                  {settings.contactEmail}
                </a>
                .
              </>
            )}
          </p>
        )}
        {state === "open" && (
          <RegistrationForm config={config} now={now} paypalClientId={process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || null} />
        )}
      </section>
    </>
  );
}

export default async function RegistrationPage() {
  const photos = await getSitePhotos();
  return (
    <PageShell
      title="Registration"
      intro="Register to attend in person in Pennsylvania or virtually. Each accepted paper needs one paid registration from one of its authors."
      crumb="registration"
      photo={photos.registration}
      chips={["Prices in USD", "In person or virtual", "PayPal or bank transfer"]}
    >
      <Suspense fallback={<p className="text-muted-foreground">Loading fees…</p>}>
        <RegistrationBody />
      </Suspense>
    </PageShell>
  );
}
