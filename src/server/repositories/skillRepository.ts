import type { Skill, SkillLevel } from "../../shared/types";

export interface UserSkillRow {
  id: number;
  skill_id: number;
  name: string;
  category: string | null;
  level: string;
  description: string | null;
  started_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSkillWrite {
  level: string;
  description: string | null;
  startedAt: string | null;
  notes: string | null;
}

export function mapUserSkillRow(row: UserSkillRow): Skill {
  return {
    id: row.id,
    skillId: row.skill_id,
    name: row.name,
    category: row.category,
    level: row.level as SkillLevel,
    description: row.description,
    startedAt: row.started_at,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const USER_SKILL_SELECT = `
  SELECT us.id, us.skill_id, s.name, s.category, us.level, us.description,
         us.started_at, us.notes, us.created_at, us.updated_at
  FROM user_skills us
  JOIN skills s ON s.id = us.skill_id
`;

export const skillRepository = {
  async listByUser(db: D1Database, userId: number): Promise<Skill[]> {
    const result = await db
      .prepare(
        `${USER_SKILL_SELECT}
         WHERE us.user_id = ?
         ORDER BY (s.category IS NULL) ASC, s.category COLLATE NOCASE ASC, s.name COLLATE NOCASE ASC`,
      )
      .bind(userId)
      .all<UserSkillRow>();
    return result.results.map(mapUserSkillRow);
  },

  async findById(db: D1Database, userId: number, id: number): Promise<UserSkillRow | null> {
    return db
      .prepare(`${USER_SKILL_SELECT} WHERE us.id = ? AND us.user_id = ?`)
      .bind(id, userId)
      .first<UserSkillRow>();
  },

  async findCatalogSkillByName(db: D1Database, name: string): Promise<{ id: number } | null> {
    return db
      .prepare("SELECT id FROM skills WHERE name = ? COLLATE NOCASE")
      .bind(name)
      .first<{ id: number }>();
  },

  async updateCatalogSkill(
    db: D1Database,
    skillId: number,
    name: string,
    category: string | null,
  ): Promise<void> {
    await db
      .prepare("UPDATE skills SET name = ?, category = ? WHERE id = ?")
      .bind(name, category, skillId)
      .run();
  },

  async findOrCreateCatalogSkill(
    db: D1Database,
    name: string,
    category: string | null,
  ): Promise<number> {
    const existing = await this.findCatalogSkillByName(db, name);
    if (existing) {
      await db.prepare("UPDATE skills SET name = ?, category = ? WHERE id = ?")
        .bind(name, category, existing.id)
        .run();
      return existing.id;
    }
    const result = await db
      .prepare("INSERT INTO skills (name, category) VALUES (?, ?)")
      .bind(name, category)
      .run();
    return Number(result.meta.last_row_id);
  },

  async findUserSkillByCatalogId(
    db: D1Database,
    userId: number,
    skillId: number,
  ): Promise<{ id: number } | null> {
    return db
      .prepare("SELECT id FROM user_skills WHERE user_id = ? AND skill_id = ?")
      .bind(userId, skillId)
      .first<{ id: number }>();
  },

  async createUserSkill(
    db: D1Database,
    userId: number,
    skillId: number,
    data: UserSkillWrite,
    now: string,
  ): Promise<number> {
    const result = await db
      .prepare(
        `INSERT INTO user_skills
          (user_id, skill_id, level, description, started_at, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        userId,
        skillId,
        data.level,
        data.description,
        data.startedAt,
        data.notes,
        now,
        now,
      )
      .run();
    return Number(result.meta.last_row_id);
  },

  async updateUserSkill(
    db: D1Database,
    userId: number,
    id: number,
    skillId: number,
    data: UserSkillWrite,
    now: string,
  ): Promise<void> {
    await db
      .prepare(
        `UPDATE user_skills
         SET skill_id = ?, level = ?, description = ?, started_at = ?, notes = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      )
      .bind(skillId, data.level, data.description, data.startedAt, data.notes, now, id, userId)
      .run();
  },

  async removeUserSkill(db: D1Database, userId: number, id: number): Promise<boolean> {
    const result = await db
      .prepare("DELETE FROM user_skills WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .run();
    return result.meta.changes > 0;
  },

  async countOwned(db: D1Database, userId: number, ids: number[]): Promise<number> {
    if (ids.length === 0) return 0;
    const unique = [...new Set(ids)];
    const placeholders = unique.map(() => "?").join(", ");
    const row = await db
      .prepare(
        `SELECT COUNT(*) AS count FROM user_skills WHERE user_id = ? AND id IN (${placeholders})`,
      )
      .bind(userId, ...unique)
      .first<{ count: number }>();
    return row?.count ?? 0;
  },

  async findSkillsForActivities(
    db: D1Database,
    activityIds: number[],
  ): Promise<Map<number, Skill[]>> {
    const map = new Map<number, Skill[]>();
    if (activityIds.length === 0) return map;
    const placeholders = activityIds.map(() => "?").join(", ");
    const result = await db
      .prepare(
        `SELECT las.activity_id, us.id, us.skill_id, s.name, s.category, us.level,
                us.description, us.started_at, us.notes, us.created_at, us.updated_at
         FROM learning_activity_skills las
         JOIN user_skills us ON us.id = las.user_skill_id
         JOIN skills s ON s.id = us.skill_id
         WHERE las.activity_id IN (${placeholders})
         ORDER BY s.name COLLATE NOCASE ASC`,
      )
      .bind(...activityIds)
      .all<UserSkillRow & { activity_id: number }>();
    for (const row of result.results) {
      const list = map.get(row.activity_id) ?? [];
      list.push(mapUserSkillRow(row));
      map.set(row.activity_id, list);
    }
    return map;
  },

  async findSkillsForProjects(
    db: D1Database,
    projectIds: number[],
  ): Promise<Map<number, Skill[]>> {
    const map = new Map<number, Skill[]>();
    if (projectIds.length === 0) return map;
    const placeholders = projectIds.map(() => "?").join(", ");
    const result = await db
      .prepare(
        `SELECT ps.project_id, us.id, us.skill_id, s.name, s.category, us.level,
                us.description, us.started_at, us.notes, us.created_at, us.updated_at
         FROM project_skills ps
         JOIN user_skills us ON us.id = ps.user_skill_id
         JOIN skills s ON s.id = us.skill_id
         WHERE ps.project_id IN (${placeholders})
         ORDER BY s.name COLLATE NOCASE ASC`,
      )
      .bind(...projectIds)
      .all<UserSkillRow & { project_id: number }>();
    for (const row of result.results) {
      const list = map.get(row.project_id) ?? [];
      list.push(mapUserSkillRow(row));
      map.set(row.project_id, list);
    }
    return map;
  },

  async countByUser(db: D1Database, userId: number): Promise<number> {
    const row = await db
      .prepare("SELECT COUNT(*) AS count FROM user_skills WHERE user_id = ?")
      .bind(userId)
      .first<{ count: number }>();
    return row?.count ?? 0;
  },
};
