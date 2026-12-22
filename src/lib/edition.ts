/** The conference edition that public pages and admin screens work on. */
export function activeEdition(): number {
  return Number(process.env.ACTIVE_EDITION ?? 2027);
}
