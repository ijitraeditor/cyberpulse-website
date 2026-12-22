/** Title and width shared by the public content pages. */
export function PageShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 text-ink sm:px-6">
      <h1 className="font-heading text-3xl font-bold text-navy sm:text-4xl">{title}</h1>
      {children}
    </div>
  );
}
