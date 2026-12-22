"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/upload-rules";

function problemWith(file: File): string {
  if (!IMAGE_TYPES.some((t) => t === file.type)) return "Choose a JPG, PNG, or WebP image.";
  if (file.size > MAX_IMAGE_BYTES) return "Image must be 2 MB or smaller.";
  return "";
}

/**
 * Image file input with preview and required alt text, for use inside a form.
 * It uploads nothing itself: the action receives the File under `name`
 * (size 0 when none was chosen) and the alt text under `altName`.
 */
export function ImageField({
  name,
  altName,
  defaultPath,
  defaultAlt = "",
  errors,
}: {
  name: string;
  altName: string;
  defaultPath?: string | null;
  defaultAlt?: string;
  /** Messages from the server for the file and the alt text. */
  errors?: { file?: string; alt?: string };
}) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [alt, setAlt] = useState(defaultAlt);

  // Release each object URL once it is replaced or the field goes away.
  useEffect(() => {
    if (preview) return () => URL.revokeObjectURL(preview);
  }, [preview]);

  // A form reset (React does one after a form action) empties the inputs.
  useEffect(() => {
    const form = fileRef.current?.form;
    if (!form) return;
    const onReset = () => {
      setPreview(null);
      setError("");
      setAlt(defaultAlt);
    };
    form.addEventListener("reset", onReset);
    return () => form.removeEventListener("reset", onReset);
  }, [defaultAlt]);

  function onFileChange(input: HTMLInputElement) {
    const file = input.files?.[0];
    const problem = file ? problemWith(file) : "";
    // Never submit a rejected file: an oversized body fails before the action runs.
    if (problem) input.value = "";
    setError(problem);
    setPreview(file && !problem ? URL.createObjectURL(file) : null);
  }

  const src = preview ?? defaultPath;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const fileError = error || errors?.file;

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-file`}>Image</Label>
        <input
          ref={fileRef}
          id={`${id}-file`}
          name={name}
          type="file"
          accept={IMAGE_TYPES.join(",")}
          onChange={(e) => onFileChange(e.currentTarget)}
          aria-invalid={fileError ? true : undefined}
          aria-describedby={fileError ? `${hintId} ${errorId}` : hintId}
          className="block w-full rounded-lg text-sm file:mr-3 file:rounded-md file:border file:border-input file:bg-transparent file:px-3 file:py-1.5 file:font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
        <p id={hintId} className="text-sm text-muted-foreground">
          JPG, PNG, or WebP, up to 2 MB.
        </p>
        <p id={errorId} aria-live="polite" className="text-sm text-destructive">
          {fileError}
        </p>
      </div>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element -- blob: previews can't use next/image
        <img src={src} alt={alt || "Image preview"} className="max-h-40 max-w-full rounded-md border object-contain" />
      )}
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-alt`}>Alt text (required with an image)</Label>
        <Input
          id={`${id}-alt`}
          name={altName}
          required={Boolean(src)}
          defaultValue={defaultAlt}
          onChange={(e) => setAlt(e.currentTarget.value)}
          aria-invalid={errors?.alt ? true : undefined}
          aria-describedby={errors?.alt ? `${id}-alt-hint ${id}-alt-error` : `${id}-alt-hint`}
        />
        <p id={`${id}-alt-hint`} className="text-sm text-muted-foreground">
          Describe the image for people who can&apos;t see it.
        </p>
        <p id={`${id}-alt-error`} aria-live="polite" className="text-sm text-destructive">
          {errors?.alt}
        </p>
      </div>
    </div>
  );
}
