import { slugify } from "@/lib/toc";
import { h2 } from "./styles";

/** A section heading the "On this page" menu can link to and focus. */
export function H2({ children, id }: { children: string; id?: string }) {
  return (
    <h2 id={id ?? slugify(children)} tabIndex={-1} className={`${h2} scroll-mt-24 focus:outline-none`}>
      {children}
    </h2>
  );
}
