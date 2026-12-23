import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Production runs on Hostinger's MariaDB, which rejects some MySQL-only SQL.
const dir = path.resolve("src/db/migrations");
const files = readdirSync(dir).filter((f) => f.endsWith(".sql"));

describe("migrations run on MariaDB", () => {
  it.each(files)("%s has no serial AUTO_INCREMENT", (file) => {
    expect(readFileSync(path.join(dir, file), "utf8")).not.toMatch(/\bserial\b/i);
  });
});
