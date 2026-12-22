/** The conference edition that public pages and admin screens work on. */
export function activeEdition(): number {
  // Unset, empty or nonsense values all mean the current edition.
  const edition = Number(process.env.ACTIVE_EDITION) || 2027;
  return Number.isInteger(edition) && edition >= 2000 && edition <= 2100 ? edition : 2027;
}
