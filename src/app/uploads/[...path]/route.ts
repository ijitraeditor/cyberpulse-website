import { readFile } from "node:fs/promises";
import { connection } from "next/server";
import { resolveUpload } from "@/lib/uploads";

const notFound = () =>
  new Response("Not found", { status: 404, headers: { "X-Content-Type-Options": "nosniff" } });

export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  // Read from disk on every request: never prerender under cacheComponents.
  await connection();
  const found = await resolveUpload((await params).path);
  if (!found) return notFound();

  let bytes: Buffer<ArrayBuffer>;
  try {
    bytes = await readFile(found.file);
  } catch {
    return notFound(); // e.g. a directory, or deleted since it was resolved
  }
  return new Response(bytes, {
    headers: {
      "Content-Type": found.contentType,
      "Content-Length": String(bytes.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
