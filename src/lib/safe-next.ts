/** Only same-site paths under /admin are honored (no open redirects). */
export function safeNext(next: unknown): string {
  if (
    typeof next === "string" &&
    /^\/admin(?:[/?#]|$)/.test(next) &&
    !next.includes("\\") &&
    !next.startsWith("//")
  ) {
    return next;
  }
  return "/admin";
}
