import { getCookie } from "hono/cookie";
import { createMiddleware } from "hono/factory";
import { nowIso } from "../helpers/date";
import { unauthorized } from "../helpers/errors";
import { authRepository } from "../repositories/authRepository";
import type { AppEnv } from "../types/env";

export const SESSION_COOKIE = "mds_session";

export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE);
  if (!token) throw unauthorized();

  const session = await authRepository.findSessionWithUser(c.env.DB, token, nowIso());
  if (!session) throw unauthorized("Sesi tidak valid atau sudah berakhir. Silakan login kembali.");

  c.set("user", { id: session.user_id, email: session.email });
  c.set("sessionId", session.id);
  await next();
});
