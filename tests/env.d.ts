/// <reference types="@cloudflare/vitest-plugin/types" />

import type { D1Migration } from "@cloudflare/vitest-plugin";
import type { Env } from "../src/server/types/env";

declare module "cloudflare:test" {
  // Controls the type of `import("cloudflare:test").env`.
  interface ProvidedEnv extends Env {
    TEST_MIGRATIONS: D1Migration[];
  }
}
