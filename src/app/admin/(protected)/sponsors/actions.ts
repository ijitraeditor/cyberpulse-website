"use server";

import { and, eq, max } from "drizzle-orm";
import { db } from "@/db";
import { sponsors, sponsorTiers } from "@/db/schema";
import { requireRole } from "@/lib/auth-guard";
import { guardForm } from "@/lib/form-guard";
import { activeEdition } from "@/lib/edition";
import { revalidatePublic } from "@/lib/revalidate";
import type { SponsorTierName } from "@/lib/sponsors";
import { deleteImage, saveImage, UploadError } from "@/lib/uploads";
import { fieldErrors, sponsorSchema, sponsorTierNameSchema, sponsorTierSchema } from "@/lib/validation";

export type SponsorResult = { ok: true } | { ok: false; errors: Record<string, string[]> };
export type SponsorFormState = SponsorResult | null;

const fail = (field: string, message: string): SponsorResult => ({ ok: false, errors: { [field]: [message] } });
const MISSING = () => fail("form", "That sponsor no longer exists. Reload the page.");

/** A sponsor of the active edition. */
const inEdition = (id: number) => and(eq(sponsors.id, id), eq(sponsors.edition, activeEdition()));

async function find(id: number) {
  if (!Number.isSafeInteger(id) || id < 1) return null;
  const [row] = await db.select().from(sponsors).where(inEdition(id));
  return row ?? null;
}

/** Validates everything, including the logo and alt rules, before anything is written. */
function parse(formData: FormData, existingLogo: string | null) {
  const text = (name: string) => String(formData.get(name) ?? "");
  const file = formData.get("logo");
  const logo = file instanceof File && file.size > 0 ? file : null;
  const parsed = sponsorSchema.safeParse({
    tier: text("tier"),
    name: text("name"),
    url: text("url"),
    sortOrder: text("sortOrder"),
    logoAlt: text("logoAlt"),
  });
  const errors = parsed.success ? {} : fieldErrors(parsed.error);
  if (!logo && !existingLogo) (errors.logo ??= []).push("Choose a logo image");
  if ((logo || existingLogo) && !text("logoAlt").trim()) {
    (errors.logoAlt ??= []).push("Alt text is required for a logo");
  }
  if (!parsed.success || Object.keys(errors).length > 0) return { errors };
  return { data: parsed.data, logo };
}

async function store(logo: File) {
  try {
    return { path: (await saveImage(logo, "sponsors")).path };
  } catch (error) {
    if (!(error instanceof UploadError)) throw error;
    return {
      failure: fail(
        "logo",
        error.code === "TOO_LARGE" ? "Image must be 2 MB or smaller." : "Choose a JPG, PNG, or WebP image.",
      ),
    };
  }
}

/** The database is already updated by now, so a leftover file is only logged. */
async function discard(logoPath: string) {
  try {
    await deleteImage(logoPath);
  } catch (error) {
    console.error("Could not delete sponsor logo", logoPath, error);
  }
}

async function nextSortOrder(tier: SponsorTierName) {
  const [{ last }] = await db
    .select({ last: max(sponsors.sortOrder) })
    .from(sponsors)
    .where(and(eq(sponsors.tier, tier), eq(sponsors.edition, activeEdition())));
  return (last ?? -1) + 1;
}

export async function createSponsor(formData: FormData): Promise<SponsorResult> {
  await requireRole("admin", "editor");
  const { data, logo, errors } = parse(formData, null);
  if (!data) return { ok: false, errors };
  const saved = await store(logo!); // parse() requires a logo for a new sponsor
  if (saved.failure) return saved.failure;
  try {
    await db.insert(sponsors).values({
      ...data,
      logoPath: saved.path,
      edition: activeEdition(),
      sortOrder: data.sortOrder ?? (await nextSortOrder(data.tier)),
    });
  } catch (error) {
    await discard(saved.path);
    throw error;
  }
  revalidatePublic("sponsors");
  return { ok: true };
}

export async function updateSponsor(id: number, formData: FormData): Promise<SponsorResult> {
  await requireRole("admin", "editor");
  const current = await find(id);
  if (!current) return MISSING();
  const { data, logo, errors } = parse(formData, current.logoPath);
  if (!data) return { ok: false, errors };
  let logoPath = current.logoPath;
  if (logo) {
    const saved = await store(logo);
    if (saved.failure) return saved.failure;
    logoPath = saved.path;
  }
  try {
    await db
      .update(sponsors)
      .set({
        ...data,
        logoPath,
        sortOrder:
          data.sortOrder ??
          (data.tier === current.tier ? current.sortOrder : await nextSortOrder(data.tier)),
      })
      .where(inEdition(id));
  } catch (error) {
    if (logo) await discard(logoPath);
    throw error;
  }
  if (logo) await discard(current.logoPath);
  revalidatePublic("sponsors");
  return { ok: true };
}

export async function deleteSponsor(id: number): Promise<SponsorResult> {
  await requireRole("admin", "editor");
  const current = await find(id);
  if (!current) return MISSING();
  await db.delete(sponsors).where(inEdition(id));
  await discard(current.logoPath);
  revalidatePublic("sponsors");
  return { ok: true };
}

/** Creates the tier's row if the edition has none yet. */
export async function saveTier(name: SponsorTierName, formData: FormData): Promise<SponsorResult> {
  await requireRole("admin", "editor");
  const tier = sponsorTierNameSchema.safeParse(name);
  if (!tier.success) return fail("form", "Unknown tier. Reload the page.");
  const parsed = sponsorTierSchema.safeParse({
    benefits: String(formData.get("benefits") ?? ""),
    priceText: String(formData.get("priceText") ?? ""),
  });
  if (!parsed.success) return { ok: false, errors: fieldErrors(parsed.error) };
  const match = and(eq(sponsorTiers.name, tier.data), eq(sponsorTiers.edition, activeEdition()));
  const [existing] = await db.select({ id: sponsorTiers.id }).from(sponsorTiers).where(match);
  if (existing) await db.update(sponsorTiers).set(parsed.data).where(match);
  else await db.insert(sponsorTiers).values({ ...parsed.data, name: tier.data, edition: activeEdition() });
  revalidatePublic("sponsors");
  return { ok: true };
}

/** useActionState adapter: a null id creates, otherwise updates. */
export async function saveSponsor(
  id: number | null,
  _prev: SponsorFormState,
  formData: FormData,
): Promise<SponsorFormState> {
  return guardForm(() => (id === null ? createSponsor(formData) : updateSponsor(id, formData)));
}

/** useActionState adapter for a tier form. */
export async function saveTierAction(
  name: SponsorTierName,
  _prev: SponsorFormState,
  formData: FormData,
): Promise<SponsorFormState> {
  return guardForm(() => saveTier(name, formData));
}
