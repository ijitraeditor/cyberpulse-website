import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageShell } from "@/components/site/PageShell";
import { getRegistrationForToken } from "@/lib/registration/service";
import { VisaForm } from "./VisaForm";

export const metadata: Metadata = {
  title: "Visa invitation letter · CyberPulse 2027",
  robots: { index: false, follow: false },
};

type Search = Promise<{ [key: string]: string | string[] | undefined }>;

async function VisaBody({ searchParams }: { searchParams: Search }) {
  const { reg: regNo, t } = await searchParams;
  const reg = typeof regNo === "string" && typeof t === "string" ? await getRegistrationForToken(regNo, t) : null;
  if (!reg) notFound();
  return (
    <>
      <p>
        Registration {reg.regNo}, {reg.fullName}. We use these details only to write your invitation letter. See the
        privacy policy for how long we keep them.
      </p>
      <div className="mt-6 max-w-xl">
        <VisaForm regNo={reg.regNo!} token={t as string} />
      </div>
    </>
  );
}

export default function VisaPage({ searchParams }: { searchParams: Search }) {
  return (
    <PageShell title="Visa invitation letter" intro="Request a letter to support your US visa application." crumb="registration">
      <Suspense fallback={null}>
        <VisaBody searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}
