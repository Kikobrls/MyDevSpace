import type { Context } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";
import { ok } from "../helpers/http";
import { SESSION_COOKIE } from "../middleware/auth";
import { authService } from "../services/authService";
import type { AppEnv } from "../types/env";
import { parseBody } from "../validators/common";
import { loginSchema } from "../validators/profile";

const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

function isSecureRequest(c: Context<AppEnv>): boolean {
  return new URL(c.req.url).protocol === "https:";
}

export const authController = {
  async login(c: Context<AppEnv>) {
    const body = await parseBody(c, loginSchema);
    const forwarded = c.req.header("x-forwarded-for");
    const ip =
      c.req.header("cf-connecting-ip") ??
      forwarded?.split(",")[0]?.trim() ??
      "unknown";

    const result = await authService.login(c.env.DB, body.email, body.password, ip);

    setCookie(c, SESSION_COOKIE, result.token, {
      httpOnly: true,
      secure: isSecureRequest(c),
      sameSite: "Lax",
      path: "/",
      maxAge: SESSION_MAX_AGE_SECONDS,
    });

    return ok(c, { user: result.user, expiresAt: result.expiresAt });
  },

  async logout(c: Context<AppEnv>) {
    await authService.logout(c.env.DB, c.get("sessionId"));
    deleteCookie(c, SESSION_COOKIE, {
      path: "/",
      httpOnly: true,
      secure: isSecureRequest(c),
      sameSite: "Lax",
    });
    return ok(c, { success: true });
  },

  async me(c: Context<AppEnv>) {
    const user = await authService.me(c.env.DB, c.get("user").id);
    return ok(c, { user });
  },
};
