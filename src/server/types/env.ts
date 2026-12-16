import type { AuthUser } from "../../shared/types";

export interface Env {
  DB: D1Database;
  ASSETS?: Fetcher;
  FILES?: R2Bucket;
  ENVIRONMENT?: string;
}

export interface AppVariables {
  user: AuthUser;
  sessionId: string;
}

export interface AppEnv {
  Bindings: Env;
  Variables: AppVariables;
}
