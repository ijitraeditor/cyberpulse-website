// ORGANIZER: review the one-line pillar descriptions.
const PILLARS = [
  {
    title: "Cybersecurity",
    text: "Defending networks, cloud platforms and data against evolving threats.",
    tile: "bg-blue",
    bar: "bg-blue",
  },
  {
    title: "Applied & Trustworthy AI",
    text: "AI that is useful in practice, and secure, robust and accountable.",
    tile: "bg-purple",
    bar: "bg-purple",
  },
  {
    title: "Cyber-Physical Systems",
    text: "Protecting the connected devices and control systems that act on the physical world.",
    tile: "bg-teal",
    bar: "bg-teal",
  },
];

export function Pillars() {
  return (
    <section aria-labelledby="pillars-title" className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <h2 id="pillars-title" className="font-heading text-3xl font-bold text-navy">
        Conference pillars
      </h2>
      <ul className="mt-8 grid gap-5 md:grid-cols-3">
        {PILLARS.map((pillar, i) => (
          <li key={pillar.title} className="flex flex-col overflow-hidden rounded-xl border bg-white">
            <div className="flex-1 p-6">
              {/* Large bold numerals: white on the blue tile meets AA for large text only. */}
              <span
                aria-hidden="true"
                className={`inline-flex size-12 items-center justify-center rounded-lg font-mono text-xl font-bold text-white ${pillar.tile}`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 font-heading text-xl font-semibold text-navy">{pillar.title}</h3>
              <p className="mt-2 text-ink">{pillar.text}</p>
            </div>
            <div aria-hidden="true" className={`h-1.5 ${pillar.bar}`} />
          </li>
        ))}
      </ul>
    </section>
  );
}
