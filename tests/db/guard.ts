import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";

/** The dev DATABASE_URL as written in .env: the process may have overridden its own. */
function devDatabaseUrl(): string | undefined {
  return existsSync(".env") ? parseEnv(readFileSync(".env", "utf8")).DATABASE_URL : undefined;
}

function target(url: string) {
  const { hostname, port, pathname } = new URL(url);
  return { server: `${hostname}:${port || 3306}`, name: decodeURIComponent(pathname.slice(1)) };
}

/** The DB tests and the e2e seed truncate every table: refuse anything but a test database. */
export function assertTestDatabase(url: string | undefined, devUrl = devDatabaseUrl()): void {
  if (!url) throw new Error("TEST_DATABASE_URL is required");
  const test = target(url);
  if (!test.name.toLowerCase().includes("test")) {
    throw new Error(`Refusing to reset "${test.name}": a test database name must contain "test"`);
  }
  const dev = devUrl ? target(devUrl) : null;
  if (url === devUrl || (dev && dev.server === test.server && dev.name === test.name)) {
    throw new Error("Refusing to reset: TEST_DATABASE_URL is the dev DATABASE_URL from .env");
  }
}
