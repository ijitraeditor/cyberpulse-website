import { randomUUID } from "node:crypto";
import { mkdir, realpath, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { IMAGE_TYPES, MAX_IMAGE_BYTES, type ImageType } from "@/lib/upload-rules";

const FOLDERS = ["committee", "sponsors", "site", "keynotes"] as const;
export type UploadFolder = (typeof FOLDERS)[number];

export class UploadError extends Error {
  constructor(public readonly code: "TOO_LARGE" | "BAD_TYPE") {
    super(code);
    this.name = "UploadError";
  }
}

const EXTENSIONS: Record<ImageType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const CONTENT_TYPES: Record<string, ImageType> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

function uploadRoot(): string {
  const dir = process.env.UPLOAD_DIR;
  if (!dir) throw new Error("UPLOAD_DIR is not set");
  // The turbopackIgnore comments stop the build from tracing the whole project.
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), dir);
}

/** The image type according to the file's leading bytes. */
function sniff(bytes: Buffer): ImageType | null {
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "image/jpeg";
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

export async function saveImage(file: File, folder: UploadFolder): Promise<{ path: string }> {
  if (!FOLDERS.includes(folder)) throw new Error("Unknown upload folder");
  if (file.size > MAX_IMAGE_BYTES) throw new UploadError("TOO_LARGE");
  const declared = IMAGE_TYPES.find((t) => t === file.type);
  if (!declared) throw new UploadError("BAD_TYPE");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (sniff(bytes) !== declared) throw new UploadError("BAD_TYPE");

  const dir = path.join(/*turbopackIgnore: true*/ uploadRoot(), folder);
  await mkdir(dir, { recursive: true });
  const name = `${randomUUID()}.${EXTENSIONS[declared]}`;
  await writeFile(path.join(/*turbopackIgnore: true*/ dir, name), bytes, { flag: "wx" });
  return { path: `/uploads/${folder}/${name}` };
}

function isInside(root: string, target: string): boolean {
  const rel = path.relative(root, target);
  return rel !== "" && rel !== ".." && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
}

// An allowlist: no separators, "%", NUL, or leading dot (so no "." or "..").
const SAFE_SEGMENT = /^[A-Za-z0-9_-][A-Za-z0-9._-]*$/;

/**
 * Maps URL segments to an image file under UPLOAD_DIR. Returns null for unsafe
 * names, non-image extensions, missing files, and symlinks that lead outside.
 */
export async function resolveUpload(
  segments: string[],
): Promise<{ file: string; contentType: ImageType } | null> {
  if (segments.length === 0 || !segments.every((s) => SAFE_SEGMENT.test(s))) return null;
  const contentType = CONTENT_TYPES[path.extname(segments[segments.length - 1]).toLowerCase()];
  if (!contentType) return null;

  const root = uploadRoot();
  try {
    const realRoot = await realpath(root);
    const file = await realpath(path.join(/*turbopackIgnore: true*/ root, ...segments));
    return isInside(realRoot, file) ? { file, contentType } : null;
  } catch {
    return null;
  }
}

/** Deletes an image by its public path. Missing files and unsafe paths are ignored. */
export async function deleteImage(publicPath: string): Promise<void> {
  const prefix = "/uploads/";
  if (!publicPath.startsWith(prefix)) return;
  const found = await resolveUpload(publicPath.slice(prefix.length).split("/"));
  if (!found) return;
  try {
    await unlink(found.file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
}
