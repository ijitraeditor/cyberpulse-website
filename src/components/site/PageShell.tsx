import type { ResolvedPhoto } from "@/db/queries/photos";
import type { TocItem } from "@/lib/toc";
import { OnThisPage } from "./OnThisPage";
import { PageBanner } from "./PageBanner";

/** Banner plus content column shared by every public page except Home. */
export function PageShell({
  title,
  intro,
  crumb,
  photo,
  chips,
  toc,
  wide = false,
  children,
}: {
  title: string;
  intro: string;
  crumb: string;
  photo?: ResolvedPhoto;
  chips?: string[];
  toc?: TocItem[];
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <PageBanner title={title} intro={intro} crumb={crumb} photo={photo} chips={chips} />
      {toc && toc.length > 0 ? (
        <div className="mx-auto grid w-full max-w-6xl gap-x-14 px-4 py-12 text-ink sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:py-16">
          <OnThisPage items={toc} />
          <div className="max-w-3xl">{children}</div>
        </div>
      ) : (
        <div className={`mx-auto w-full px-4 py-12 text-ink sm:px-6 lg:py-16 ${wide ? "max-w-6xl" : "max-w-3xl"}`}>
          {children}
        </div>
      )}
    </>
  );
}
