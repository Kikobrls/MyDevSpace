import type { Experience } from "../../shared/types";

export interface ExperienceRow {
  id: number;
  user_id: number;
  organization: string;
  position: string;
  type: string;
  start_date: string | null;
  end_date: string | null;
  description: string | null;
  achievements: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExperienceWrite {
  organization: string;
  position: string;
  type: string;
  startDate: string | null;
  endDate: string | null;
  description: string | null;
  achievements: string | null;
}

export function mapExperienceRow(row: ExperienceRow): Experience {
  return {
    id: row.id,
    organization: row.organization,
    position: row.position,
    type: row.type,
    startDate: row.start_date,
    endDate: row.end_date,
    description: row.description,
    achievements: row.achievements,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function experienceRowToWrite(row: ExperienceRow): ExperienceWrite {
  return {
    organization: row.organization,
    position: row.position,
    type: row.type,
    startDate: row.start_date,
    endDate: row.end_date,
    description: row.description,
    achievements: row.achievements,
  };
}

export const experienceRepository = {
  async listByUser(db: D1Database, userId: number): Promise<Experience[]> {
    const result = await db
      .prepare(
        `SELECT * FROM experiences WHERE user_id = ?
         ORDER BY (start_date IS NULL) ASC, start_date DESC, id DESC`,
      )
      .bind(userId)
      .all<ExperienceRow>();
    return result.results.map(mapExperienceRow);
  },

  async findById(db: D1Database, userId: number, id: number): Promise<ExperienceRow | null> {
    return db
      .prepare("SELECT * FROM experiences WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .first<ExperienceRow>();
  },

  async create(db: D1Database, userId: number, data: ExperienceWrite, now: string): Promise<number> {
    const result = await db
      .prepare(
        `INSERT INTO experiences
          (user_id, organization, position, type, start_date, end_date, description, achievements, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        userId,
        data.organization,
        data.position,
        data.type,
        data.startDate,
        data.endDate,
        data.description,
        data.achievements,
        now,
        now,
      )
      .run();
    return Number(result.meta.last_row_id);
  },

  async update(db: D1Database, userId: number, id: number, data: ExperienceWrite, now: string): Promise<void> {
    await db
      .prepare(
        `UPDATE experiences
         SET organization = ?, position = ?, type = ?, start_date = ?, end_date = ?,
             description = ?, achievements = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      )
      .bind(
        data.organization,
        data.position,
        data.type,
        data.startDate,
        data.endDate,
        data.description,
        data.achievements,
        now,
        id,
        userId,
      )
      .run();
  },

  async remove(db: D1Database, userId: number, id: number): Promise<boolean> {
    const result = await db
      .prepare("DELETE FROM experiences WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .run();
    return result.meta.changes > 0;
  },

  async countByUser(db: D1Database, userId: number): Promise<number> {
    const row = await db
      .prepare("SELECT COUNT(*) AS count FROM experiences WHERE user_id = ?")
      .bind(userId)
      .first<{ count: number }>();
    return row?.count ?? 0;
  },

  async findOwnedIds(db: D1Database, userId: number, ids: number[]): Promise<number[]> {
    if (ids.length === 0) return [];
    const unique = [...new Set(ids)];
    const placeholders = unique.map(() => "?").join(", ");
    const result = await db
      .prepare(`SELECT id FROM experiences WHERE user_id = ? AND id IN (${placeholders})`)
      .bind(userId, ...unique)
      .all<{ id: number }>();
    return result.results.map((row) => row.id);
  },
};
