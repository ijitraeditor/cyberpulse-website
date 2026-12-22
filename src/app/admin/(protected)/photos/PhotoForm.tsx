"use client";

import { startTransition, useActionState, useEffect, useTransition } from "react";
import { toast } from "sonner";
import { ImageField } from "@/components/admin/ImageField";
import { Button } from "@/components/ui/button";
import { PHOTO_LABELS, PHOTO_SLOTS, type PhotoSlot } from "@/lib/photos";
import { resetPhoto, savePhotoForm, type PhotoFormState } from "./actions";

export type AdminPhoto = { src: string; alt: string; isPlaceholder: boolean; uploaded: boolean };

function PhotoCard({ slot, photo }: { slot: PhotoSlot; photo: AdminPhoto }) {
  const label = PHOTO_LABELS[slot];
  const [state, action, pending] = useActionState<PhotoFormState, FormData>(
    savePhotoForm.bind(null, slot),
    null,
  );
  const [resetting, startReset] = useTransition();
  const errors = state && !state.ok ? state.errors : {};
  useEffect(() => {
    if (state?.ok) toast.success(`${label} saved`);
  }, [state, label]);

  return (
    <section aria-labelledby={`photo-${slot}`} className="rounded-xl border bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`photo-${slot}`} className="font-heading text-lg font-semibold text-navy">
          {label}
        </h2>
        {!photo.uploaded && <span className="text-sm text-muted-foreground">Default photo</span>}
      </div>
      <form
        action={action}
        onSubmit={(e) => {
          e.preventDefault();
          const formData = new FormData(e.currentTarget);
          startTransition(() => action(formData));
        }}
        className="mt-4 space-y-4"
        noValidate
      >
        <ImageField
          name="photo"
          altName="photoAlt"
          defaultPath={photo.src}
          defaultAlt={photo.uploaded ? photo.alt : ""}
          errors={{ file: errors.photo?.join(" "), alt: errors.photoAlt?.join(" ") }}
        />
        <p role="alert" className="text-sm text-destructive">
          {errors.form?.join(" ")}
        </p>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" disabled={pending}>
            {pending ? "Saving…" : `Save ${label.toLowerCase()}`}
          </Button>
          {photo.uploaded && (
            <Button
              type="button"
              variant="outline"
              disabled={resetting}
              aria-label={`Use default photo for ${label}`}
              onClick={() =>
                startReset(async () => {
                  try {
                    const result = await resetPhoto(slot);
                    if (result.ok) toast.success(`${label} reset to the default photo`);
                    else toast.error(result.errors.form?.join(" ") ?? "Could not reset the photo");
                  } catch {
                    toast.error("Could not reset the photo. Reload the page and try again.");
                  }
                })
              }
            >
              Use default photo
            </Button>
          )}
        </div>
      </form>
    </section>
  );
}

export function PhotoList({ photos }: { photos: Record<PhotoSlot, AdminPhoto> }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {PHOTO_SLOTS.map((slot) => (
        <PhotoCard key={slot} slot={slot} photo={photos[slot]} />
      ))}
    </div>
  );
}
