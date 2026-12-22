// @vitest-environment node
import { describe, expect, it } from "vitest";
import { assertTestDatabase } from "../db/guard";

const dev = "mysql://u:p@localhost:3306/cyberpulse_dev";

describe("assertTestDatabase", () => {
  it("accepts a separate test database", () => {
    expect(() => assertTestDatabase("mysql://u:p@localhost:3306/cyberpulse_test", dev)).not.toThrow();
  });

  it("refuses a database whose name does not say test", () => {
    expect(() => assertTestDatabase("mysql://u:p@test-host:3306/cyberpulse", dev)).toThrow(/test/);
  });

  it("refuses the dev database, however it is spelled", () => {
    const same = "mysql://u:p@localhost:3306/shared_test";
    expect(() => assertTestDatabase(same, same)).toThrow(/DATABASE_URL/);
    expect(() => assertTestDatabase("mysql://other:x@localhost/shared_test", same)).toThrow(/DATABASE_URL/);
  });

  it("refuses a missing URL", () => {
    expect(() => assertTestDatabase(undefined, dev)).toThrow(/TEST_DATABASE_URL/);
  });
});
