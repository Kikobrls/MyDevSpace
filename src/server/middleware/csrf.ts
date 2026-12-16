import { createMiddleware } from "hono/factory";
import { AppError } from "../helpers/errors";
import type { AppEnv } from "../types/env";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Cookie-based sessions are paired with SameSite=Lax and this same-origin check
// so that cross-site form/fetch submissions cannot trigger state changes.
export const sameOriginGuard = createMiddleware<AppEnv>(async (c, next) => {
  if (SAFE_METHODS.has(c.req.method.toUpperCase())) {
    await next();
    return;
  }

  const fetchSite = c.req.header("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    throw new AppError(403, "CSRF_REJECTED", "Permintaan lintas situs ditolak.");
  }

  const origin = c.req.header("origin");
  if (origin) {
    let originHost: string;
    try {
      originHost = new URL(origin).host;
    } catch {
      throw new AppError(403, "CSRF_REJECTED", "Asal permintaan tidak valid.");
    }
    if (originHost !== new URL(c.req.url).host) {
      throw new AppError(403, "CSRF_REJECTED", "Asal permintaan tidak diizinkan.");
    }
  }

  await next();
});
