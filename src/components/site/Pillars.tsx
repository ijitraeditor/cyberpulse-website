import { SectionTitle } from "./SectionTitle";

// ORGANIZER: review the one-line pillar descriptions.
const PILLARS = [
  {
    title: "Cybersecurity",
    text: "Defending networks, systems and data against evolving threats.",
    bar: "bg-blue",
    icon: "text-blue",
    path: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
  },
  {
    title: "Applied & Trustworthy AI",
    text: "AI that is useful in practice, and secure, robust and accountable.",
    bar: "bg-purple",
    icon: "text-purple",
    path: "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3",
  },
  {
    title: "Cloud",
    text: "Securing cloud platforms, services and the networks that connect them.",
    bar: "bg-sky",
    icon: "text-navy-700",
    path: "M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.5A3.3 3.3 0 0 0 7 18z",
  },
  {
    title: "Cyber-Physical Systems",
    text: "Protecting the connected devices and control systems that act on the physical world.",
    bar: "bg-teal",
    icon: "text-teal",
    path: "M5 7h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zM7 7V4M17 7V4M7 20v-3M17 20v-3",
  },
];

export function Pillars() {
  return (
    <section aria-labelledby="pillars-title" className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6">
      <SectionTitle
        index={1}
        id="pillars-title"
        title="Four pillars, one conference"
        intro="CyberPulse covers how we secure intelligent, connected systems, from the model to the machine."
      />
      <ul className="grid overflow-hidden rounded-2xl border sm:grid-cols-2 lg:grid-cols-4">
        {PILLARS.map((pillar) => (
          <li key={pillar.title} className="relative border-b bg-white p-7 last:border-b-0 sm:[&:nth-child(odd)]:border-r lg:border-b-0 lg:border-r lg:last:border-r-0">
            <div aria-hidden="true" className={`absolute inset-x-0 top-0 h-1 ${pillar.bar}`} />
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className={`size-8 ${pillar.icon}`}>
              <path d={pillar.path} />
            </svg>
            <h3 className="mt-4 font-heading text-xl font-semibold text-navy">{pillar.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-gray">{pillar.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
