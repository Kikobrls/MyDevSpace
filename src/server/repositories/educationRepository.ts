import type { Education } from "../../shared/types";

export interface EducationRow {
  id: number;
  user_id: number;
  institution: string;
  level: string;
  major: string | null;
  start_year: number | null;
  end_year: number | null;
  status: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface EducationWrite {
  institution: string;
  level: string;
  major: string | null;
  startYear: number | null;
  endYear: number | null;
  status: string;
  description: string | null;
}

export function mapEducationRow(row: EducationRow): Education {
  return {
    id: row.id,
    institution: row.institution,
    level: row.level,
    major: row.major,
    startYear: row.start_year,
    endYear: row.end_year,
    status: row.status,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function educationRowToWrite(row: EducationRow): EducationWrite {
  return {
    institution: row.institution,
    level: row.level,
    major: row.major,
    startYear: row.start_year,
    endYear: row.end_year,
    status: row.status,
    description: row.description,
  };
}

export const educationRepository = {
  async listByUser(db: D1Database, userId: number): Promise<Education[]> {
    const rows = await db
      .prepare(
        `SELECT * FROM educations WHERE user_id = ?
         ORDER BY (start_year IS NULL) ASC, start_year DESC, id DESC`,
      )
      .bind(userId)
      .all<EducationRow>();
    return rows.results.map(mapEducationRow);
  },

  async findById(db: D1Database, userId: number, id: number): Promise<EducationRow | null> {
    return db
      .prepare("SELECT * FROM educations WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .first<EducationRow>();
  },

  async create(db: D1Database, userId: number, data: EducationWrite, now: string): Promise<number> {
    const result = await db
      .prepare(
        `INSERT INTO educations
          (user_id, institution, level, major, start_year, end_year, status, description, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        userId,
        data.institution,
        data.level,
        data.major,
        data.startYear,
        data.endYear,
        data.status,
        data.description,
        now,
        now,
      )
      .run();
    return Number(result.meta.last_row_id);
  },

  async update(db: D1Database, userId: number, id: number, data: EducationWrite, now: string): Promise<void> {
    await db
      .prepare(
        `UPDATE educations
         SET institution = ?, level = ?, major = ?, start_year = ?, end_year = ?,
             status = ?, description = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      )
      .bind(
        data.institution,
        data.level,
        data.major,
        data.startYear,
        data.endYear,
        data.status,
        data.description,
        now,
        id,
        userId,
      )
      .run();
  },

  async remove(db: D1Database, userId: number, id: number): Promise<boolean> {
    const result = await db
      .prepare("DELETE FROM educations WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .run();
    return result.meta.changes > 0;
  },

  async countByUser(db: D1Database, userId: number): Promise<number> {
    const row = await db
      .prepare("SELECT COUNT(*) AS count FROM educations WHERE user_id = ?")
      .bind(userId)
      .first<{ count: number }>();
    return row?.count ?? 0;
  },

  async findOwnedIds(db: D1Database, userId: number, ids: number[]): Promise<number[]> {
    if (ids.length === 0) return [];
    const unique = [...new Set(ids)];
    const placeholders = unique.map(() => "?").join(", ");
    const result = await db
      .prepare(`SELECT id FROM educations WHERE user_id = ? AND id IN (${placeholders})`)
      .bind(userId, ...unique)
      .all<{ id: number }>();
    return result.results.map((row) => row.id);
  },
};
