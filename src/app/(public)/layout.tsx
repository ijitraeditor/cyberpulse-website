import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";

// contactEmail is wired from settings in a later task.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
    </>
  );
}
