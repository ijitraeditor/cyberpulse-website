// @vitest-environment node
import { access, mkdir, mkdtemp, readdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// connection() only works inside a Next request scope.
vi.mock("next/server", () => ({ connection: vi.fn(async () => {}) }));

import nextConfig from "../../next.config";
import { GET } from "@/app/uploads/[...path]/route";
import { deleteImage, saveImage, UploadError } from "@/lib/uploads";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);
const JPG = Buffer.from(
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=",
  "base64",
);
const WEBP = Buffer.from("UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==", "base64");

const pad = (head: Buffer, size: number) => Buffer.concat([head, Buffer.alloc(size - head.length)]);
const file = (bytes: Buffer, name: string, type: string) => new File([new Uint8Array(bytes)], name, { type });
const exists = (p: string) => access(p).then(() => true, () => false);
const get = (...segments: string[]) =>
  GET(new Request("http://localhost/uploads"), { params: Promise.resolve({ path: segments }) });

let base: string;
let root: string;
let outside: string;

beforeAll(async () => {
  base = await mkdtemp(path.join(tmpdir(), "uploads-test-"));
  root = path.join(base, "uploads");
  await mkdir(root);
  outside = path.join(base, "secret.png");
  await writeFile(outside, PNG);
  process.env.UPLOAD_DIR = root;
});

afterAll(async () => {
  await rm(base, { recursive: true, force: true });
});

const onDisk = (publicPath: string) => path.join(root, publicPath.replace(/^\/uploads\//, ""));

describe("saveImage", () => {
  it("rejects a 3 MB PNG as TOO_LARGE", async () => {
    const big = file(pad(PNG, 3 * 1024 * 1024), "big.png", "image/png");
    const err = await saveImage(big, "committee").catch((e) => e);
    expect(err).toBeInstanceOf(UploadError);
    expect(err.code).toBe("TOO_LARGE");
  });

  it("accepts exactly 2 MB and rejects one byte more", async () => {
    const max = 2 * 1024 * 1024;
    await expect(saveImage(file(pad(PNG, max), "a.png", "image/png"), "committee")).resolves.toBeDefined();
    await expect(saveImage(file(pad(PNG, max + 1), "a.png", "image/png"), "committee")).rejects.toMatchObject({
      code: "TOO_LARGE",
    });
  });

  it.each([
    ["text bytes named .png", Buffer.from("hello, not an image"), "x.png", "image/png"],
    ["empty file", Buffer.alloc(0), "x.png", "image/png"],
    ["disallowed MIME with PNG bytes", PNG, "x.svg", "image/svg+xml"],
    ["MIME that disagrees with the bytes", PNG, "x.jpg", "image/jpeg"],
    ["RIFF file that is not WebP", Buffer.from("RIFF\0\0\0\0WAVEfmt "), "x.webp", "image/webp"],
  ])("rejects %s as BAD_TYPE", async (_label, bytes, name, type) => {
    await expect(saveImage(file(bytes, name, type), "committee")).rejects.toMatchObject({ code: "BAD_TYPE" });
  });

  it("saves a valid 10 KB PNG under a generated name", async () => {
    const bytes = pad(PNG, 10 * 1024);
    const { path: saved } = await saveImage(file(bytes, "me.png", "image/png"), "committee");
    expect(saved).toMatch(/^\/uploads\/committee\/[0-9a-f-]{36}\.png$/);
    expect((await readFile(onDisk(saved))).equals(bytes)).toBe(true);
  });

  it.each([
    [JPG, "image/jpeg", "jpg"],
    [WEBP, "image/webp", "webp"],
  ])("takes the extension from the content (%#)", async (bytes, type, ext) => {
    const { path: saved } = await saveImage(file(bytes, "../../etc/passwd.png", type), "sponsors");
    expect(saved).toMatch(new RegExp(`^/uploads/sponsors/[0-9a-f-]{36}\\.${ext}$`));
    expect(await exists(onDisk(saved))).toBe(true);
  });

  it("refuses a folder outside the allowed set", async () => {
    await expect(saveImage(file(PNG, "a.png", "image/png"), "../x" as "sponsors")).rejects.toThrow();
    expect(await exists(path.join(base, "x"))).toBe(false);
  });

  it("resolves a relative UPLOAD_DIR against the working directory", async () => {
    process.env.UPLOAD_DIR = path.relative(process.cwd(), root);
    try {
      const { path: saved } = await saveImage(file(PNG, "a.png", "image/png"), "committee");
      expect(await exists(onDisk(saved))).toBe(true);
    } finally {
      process.env.UPLOAD_DIR = root;
    }
  });
});

describe("GET /uploads/[...path]", () => {
  it.each([
    [PNG, "image/png"],
    [JPG, "image/jpeg"],
    [WEBP, "image/webp"],
  ])("serves a saved file with its content type (%#)", async (bytes, type) => {
    const { path: saved } = await saveImage(file(bytes, "a", type), "committee");
    const res = await get(...saved.split("/").slice(2));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe(type);
    expect(res.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(Buffer.from(await res.arrayBuffer()).equals(bytes)).toBe(true);
  });

  it.each([
    [["..", "..", "etc", "passwd"]],
    [["..", "secret.png"]],
    [["committee", "..", "..", "secret.png"]],
    [["%2e%2e", "secret.png"]],
    [["..%2fsecret.png"]],
    [["../secret.png"]],
    [["..\\secret.png"]],
    [["a\0.png"]],
    [["committee", "missing.png"]],
    [["committee"]],
    [[]],
  ])("returns 404 for %j", async (segments) => {
    expect((await get(...segments)).status).toBe(404);
  });

  it("returns 404 for an absolute path", async () => {
    expect((await get(outside)).status).toBe(404);
  });

  it("returns 404 for a non-image file or a directory named like an image", async () => {
    await writeFile(path.join(root, "notes.txt"), "x");
    await mkdir(path.join(root, "dir.png"));
    expect((await get("notes.txt")).status).toBe(404);
    expect((await get("dir.png")).status).toBe(404);
  });

  it("does not follow symlinks that leave UPLOAD_DIR", async () => {
    await symlink(outside, path.join(root, "link.png"));
    await symlink(base, path.join(root, "up"));
    expect((await get("link.png")).status).toBe(404);
    expect((await get("up", "secret.png")).status).toBe(404);
  });
});

describe("deleteImage", () => {
  it("removes a saved file and ignores a second call", async () => {
    const { path: saved } = await saveImage(file(PNG, "a.png", "image/png"), "committee");
    await deleteImage(saved);
    expect(await exists(onDisk(saved))).toBe(false);
    await expect(deleteImage(saved)).resolves.toBeUndefined();
  });

  it("does not touch files outside UPLOAD_DIR", async () => {
    const secret = path.join(base, "secret");
    await writeFile(secret, "keep");
    await symlink(base, path.join(root, "up2"));
    for (const p of [
      "/uploads/../secret",
      "/uploads/../secret.png",
      "/uploads/committee/../../secret.png",
      "/uploads/%2e%2e/secret.png",
      "/uploads/up2/secret.png",
      outside,
      "../secret.png",
    ]) {
      await deleteImage(p);
    }
    expect(await exists(secret)).toBe(true);
    expect(await exists(outside)).toBe(true);
    expect((await readdir(base)).sort()).toEqual(["secret", "secret.png", "uploads"]);
  });
});

describe("next.config", () => {
  it("lets a server action receive a 2 MB image", () => {
    expect(nextConfig.experimental?.serverActions?.bodySizeLimit).toBe("3mb");
  });
});
