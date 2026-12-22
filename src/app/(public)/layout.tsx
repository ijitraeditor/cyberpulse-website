import { Suspense } from "react";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";
import { getSettings } from "@/db/queries/settings";

async function SiteFooter() {
  const { contactEmail, locationLine } = await getSettings();
  return <Footer contactEmail={contactEmail || undefined} locationLine={locationLine} />;
}

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Suspense fallback={<Footer />}>
        <SiteFooter />
      </Suspense>
    </>
  );
}
