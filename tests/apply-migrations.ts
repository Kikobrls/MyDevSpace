import { applyD1Migrations, env } from "cloudflare:test";

// Runs inside the Workers test runner before each test file, with isolated storage per test.
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
