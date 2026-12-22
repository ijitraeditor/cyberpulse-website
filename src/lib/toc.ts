export type TocItem = { id: string; label: string };

/** "Who we share it with" → "who-we-share-it-with". */
export function slugify(label: string): string {
  return label
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export const tocItems = (labels: string[]): TocItem[] => labels.map((label) => ({ id: slugify(label), label }));
