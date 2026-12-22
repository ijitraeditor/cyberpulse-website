/** Home-page section heading: a mono index ("/01") beside the h2. */
export function SectionTitle({
  index,
  id,
  title,
  intro,
  dark = false,
}: {
  index: number;
  id: string;
  title: string;
  intro?: string;
  dark?: boolean;
}) {
  return (
    <div className="mb-10">
      <div className="flex items-baseline gap-3">
        <span aria-hidden="true" className={`font-mono text-sm ${dark ? "text-sky" : "text-blue"}`}>
          {`/${String(index).padStart(2, "0")}`}
        </span>
        <h2
          id={id}
          className={`font-heading text-3xl font-bold tracking-tight sm:text-4xl ${dark ? "text-white" : "text-navy"}`}
        >
          {title}
        </h2>
      </div>
      {intro && <p className={`mt-3 max-w-2xl ${dark ? "text-white/75" : "text-gray"}`}>{intro}</p>}
    </div>
  );
}
