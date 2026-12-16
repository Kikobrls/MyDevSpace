import type { AuthUser } from "../../shared/types";
import { generateToken, verifyPassword } from "../helpers/crypto";
import { addDays, addSeconds } from "../helpers/date";
import { AppError, unauthorized } from "../helpers/errors";
import { authRepository } from "../repositories/authRepository";

const SESSION_TTL_DAYS = 7;
const MAX_LOGIN_ATTEMPTS = 8;
const LOGIN_WINDOW_SECONDS = 15 * 60;

// Well-formed but intentionally unmatchable hash so unknown emails take the same work
// as wrong passwords for a real account.
const DUMMY_HASH =
  "pbkdf2_sha256$100000$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=";

export interface LoginResult {
  user: AuthUser;
  token: string;
  expiresAt: string;
}

export const authService = {
  async login(db: D1Database, email: string, password: string, ip: string): Promise<LoginResult> {
    const key = `login:${ip}`;
    const now = new Date();
    const nowStr = now.toISOString();

    const attempt = await authRepository.getLoginAttempts(db, key);
    if (attempt && attempt.reset_at > nowStr && attempt.attempts >= MAX_LOGIN_ATTEMPTS) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((Date.parse(attempt.reset_at) - now.getTime()) / 1000),
      );
      throw new AppError(
        429,
        "RATE_LIMITED",
        "Terlalu banyak percobaan login. Coba lagi nanti.",
        { retryAfterSeconds },
      );
    }

    const user = await authRepository.findUserByEmail(db, email);
    const valid = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);

    if (!user || !valid) {
      const windowActive = Boolean(attempt && attempt.reset_at > nowStr);
      const attempts = (windowActive ? attempt?.attempts ?? 0 : 0) + 1;
      const resetAt = windowActive
        ? (attempt?.reset_at ?? addSeconds(now, LOGIN_WINDOW_SECONDS))
        : addSeconds(now, LOGIN_WINDOW_SECONDS);
      await authRepository.setLoginAttempts(db, key, attempts, resetAt);
      throw new AppError(401, "INVALID_CREDENTIALS", "Email atau password salah.");
    }

    await authRepository.clearLoginAttempts(db, key);
    await authRepository.deleteExpiredSessions(db, nowStr);

    const token = generateToken();
    const expiresAt = addDays(now, SESSION_TTL_DAYS);
    await authRepository.createSession(db, token, user.id, expiresAt);

    return { user: { id: user.id, email: user.email }, token, expiresAt };
  },

  async logout(db: D1Database, sessionId: string): Promise<void> {
    await authRepository.deleteSession(db, sessionId);
  },

  async me(db: D1Database, userId: number): Promise<AuthUser> {
    const user = await authRepository.findUserById(db, userId);
    if (!user) throw unauthorized();
    return { id: user.id, email: user.email };
  },
};
