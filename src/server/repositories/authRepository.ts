export interface UserRow {
  id: number;
  email: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

export interface SessionWithUser {
  id: string;
  user_id: number;
  email: string;
  expires_at: string;
}

export interface LoginAttemptRow {
  key: string;
  attempts: number;
  reset_at: string;
}

export const authRepository = {
  async countUsers(db: D1Database): Promise<number> {
    const row = await db.prepare("SELECT COUNT(*) AS count FROM users").first<{ count: number }>();
    return row?.count ?? 0;
  },

  async findUserByEmail(db: D1Database, email: string): Promise<UserRow | null> {
    return db.prepare("SELECT * FROM users WHERE email = ?").bind(email).first<UserRow>();
  },

  async findUserById(db: D1Database, id: number): Promise<UserRow | null> {
    return db.prepare("SELECT * FROM users WHERE id = ?").bind(id).first<UserRow>();
  },

  async createUser(db: D1Database, email: string, passwordHash: string): Promise<number> {
    const result = await db
      .prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)")
      .bind(email, passwordHash)
      .run();
    return Number(result.meta.last_row_id);
  },

  async createSession(
    db: D1Database,
    id: string,
    userId: number,
    expiresAt: string,
  ): Promise<void> {
    await db
      .prepare("INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)")
      .bind(id, userId, expiresAt)
      .run();
  },

  async findSessionWithUser(
    db: D1Database,
    sessionId: string,
    now: string,
  ): Promise<SessionWithUser | null> {
    return db
      .prepare(
        `SELECT s.id, s.user_id, u.email, s.expires_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.id = ? AND s.expires_at > ?`,
      )
      .bind(sessionId, now)
      .first<SessionWithUser>();
  },

  async deleteSession(db: D1Database, sessionId: string): Promise<void> {
    await db.prepare("DELETE FROM sessions WHERE id = ?").bind(sessionId).run();
  },

  async deleteExpiredSessions(db: D1Database, now: string): Promise<void> {
    await db.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now).run();
  },

  async deleteSessionsForUser(db: D1Database, userId: number): Promise<void> {
    await db.prepare("DELETE FROM sessions WHERE user_id = ?").bind(userId).run();
  },

  async getLoginAttempts(db: D1Database, key: string): Promise<LoginAttemptRow | null> {
    return db
      .prepare("SELECT key, attempts, reset_at FROM login_attempts WHERE key = ?")
      .bind(key)
      .first<LoginAttemptRow>();
  },

  async setLoginAttempts(
    db: D1Database,
    key: string,
    attempts: number,
    resetAt: string,
  ): Promise<void> {
    await db
      .prepare(
        `INSERT INTO login_attempts (key, attempts, reset_at) VALUES (?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET attempts = excluded.attempts, reset_at = excluded.reset_at`,
      )
      .bind(key, attempts, resetAt)
      .run();
  },

  async clearLoginAttempts(db: D1Database, key: string): Promise<void> {
    await db.prepare("DELETE FROM login_attempts WHERE key = ?").bind(key).run();
  },
};
