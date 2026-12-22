import Link from "next/link";

export function Logo() {
  return (
    <Link
      href="/"
      className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded font-heading text-base font-bold min-[360px]:text-lg text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky"
    >
      <span aria-hidden="true" className="cp-dot size-2.5 rounded-full bg-sky" />
      CyberPulse 2027
    </Link>
  );
}
