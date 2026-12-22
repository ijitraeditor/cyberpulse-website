import { assertTestDatabase } from "./guard";

// Point the app's DB connection at the test database before "@/db" loads.
const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("TEST_DATABASE_URL is required for DB tests");
assertTestDatabase(url);
process.env.DATABASE_URL = url;
process.env.SEED_ADMIN_EMAIL ||= "admin@example.test";
process.env.SEED_ADMIN_PASSWORD ||= "test-password-123";
