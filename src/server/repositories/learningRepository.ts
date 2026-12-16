import type {
  LearningActivity,
  LearningEvidence,
  LearningNote,
  Skill,
} from "../../shared/types";

export interface ActivityRow {
  id: number;
  user_id: number;
  title: string;
  description: string | null;
  category: string;
  source_name: string | null;
  source_url: string | null;
  start_date: string | null;
  target_date: string | null;
  completed_date: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ActivityWrite {
  title: string;
  description: string | null;
  category: string;
  sourceName: string | null;
  sourceUrl: string | null;
  startDate: string | null;
  targetDate: string | null;
  completedDate: string | null;
  status: string;
}

export interface NoteRow {
  id: number;
  activity_id: number;
  user_id: number;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface NoteWrite {
  title: string;
  content: string;
}

export interface EvidenceRow {
  id: number;
  activity_id: number;
  user_id: number;
  type: string;
  title: string | null;
  url: string | null;
  file_key: string | null;
  created_at: string;
}

export interface EvidenceWrite {
  type: string;
  title: string | null;
  url: string | null;
  fileKey: string | null;
}

export interface ActivityListOptions {
  page: number;
  pageSize: number;
  search: string;
  status: string;
  category: string;
}

export function mapActivityRow(row: ActivityRow, skills: Skill[] = []): LearningActivity {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    sourceName: row.source_name,
    sourceUrl: row.source_url,
    startDate: row.start_date,
    targetDate: row.target_date,
    completedDate: row.completed_date,
    status: row.status,
    skills,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function activityRowToWrite(row: ActivityRow): ActivityWrite {
  return {
    title: row.title,
    description: row.description,
    category: row.category,
    sourceName: row.source_name,
    sourceUrl: row.source_url,
    startDate: row.start_date,
    targetDate: row.target_date,
    completedDate: row.completed_date,
    status: row.status,
  };
}

export function mapNoteRow(row: NoteRow): LearningNote {
  return {
    id: row.id,
    activityId: row.activity_id,
    title: row.title,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapEvidenceRow(row: EvidenceRow): LearningEvidence {
  return {
    id: row.id,
    activityId: row.activity_id,
    type: row.type,
    title: row.title,
    url: row.url,
    fileKey: row.file_key,
    createdAt: row.created_at,
  };
}

function escapeLike(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

function buildFilters(userId: number, opts: Pick<ActivityListOptions, "search" | "status" | "category">) {
  const clauses = ["user_id = ?"];
  const params: (string | number)[] = [userId];
  if (opts.status) {
    clauses.push("status = ?");
    params.push(opts.status);
  }
  if (opts.category) {
    clauses.push("category = ?");
    params.push(opts.category);
  }
  if (opts.search) {
    const pattern = `%${escapeLike(opts.search)}%`;
    clauses.push(
      "(title LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' OR source_name LIKE ? ESCAPE '\\')",
    );
    params.push(pattern, pattern, pattern);
  }
  return { where: clauses.join(" AND "), params };
}

export const learningRepository = {
  async listByUser(
    db: D1Database,
    userId: number,
    opts: ActivityListOptions,
  ): Promise<{ rows: ActivityRow[]; total: number }> {
    const { where, params } = buildFilters(userId, opts);
    const totalRow = await db
      .prepare(`SELECT COUNT(*) AS count FROM learning_activities WHERE ${where}`)
      .bind(...params)
      .first<{ count: number }>();

    const offset = (opts.page - 1) * opts.pageSize;
    const result = await db
      .prepare(
        `SELECT * FROM learning_activities WHERE ${where}
         ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`,
      )
      .bind(...params, opts.pageSize, offset)
      .all<ActivityRow>();

    return { rows: result.results, total: totalRow?.count ?? 0 };
  },

  async findById(db: D1Database, userId: number, id: number): Promise<ActivityRow | null> {
    return db
      .prepare("SELECT * FROM learning_activities WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .first<ActivityRow>();
  },

  async create(db: D1Database, userId: number, data: ActivityWrite, now: string): Promise<number> {
    const result = await db
      .prepare(
        `INSERT INTO learning_activities
          (user_id, title, description, category, source_name, source_url, start_date, target_date,
           completed_date, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        userId,
        data.title,
        data.description,
        data.category,
        data.sourceName,
        data.sourceUrl,
        data.startDate,
        data.targetDate,
        data.completedDate,
        data.status,
        now,
        now,
      )
      .run();
    return Number(result.meta.last_row_id);
  },

  async update(
    db: D1Database,
    userId: number,
    id: number,
    data: ActivityWrite,
    now: string,
  ): Promise<void> {
    await db
      .prepare(
        `UPDATE learning_activities
         SET title = ?, description = ?, category = ?, source_name = ?, source_url = ?,
             start_date = ?, target_date = ?, completed_date = ?, status = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      )
      .bind(
        data.title,
        data.description,
        data.category,
        data.sourceName,
        data.sourceUrl,
        data.startDate,
        data.targetDate,
        data.completedDate,
        data.status,
        now,
        id,
        userId,
      )
      .run();
  },

  async remove(db: D1Database, userId: number, id: number): Promise<boolean> {
    const result = await db
      .prepare("DELETE FROM learning_activities WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .run();
    return result.meta.changes > 0;
  },

  async replaceSkills(db: D1Database, activityId: number, skillIds: number[]): Promise<void> {
    const statements: D1PreparedStatement[] = [
      db.prepare("DELETE FROM learning_activity_skills WHERE activity_id = ?").bind(activityId),
    ];
    for (const skillId of skillIds) {
      statements.push(
        db
          .prepare(
            "INSERT OR IGNORE INTO learning_activity_skills (activity_id, user_skill_id) VALUES (?, ?)",
          )
          .bind(activityId, skillId),
      );
    }
    await db.batch(statements);
  },

  async listNotes(db: D1Database, activityId: number): Promise<LearningNote[]> {
    const result = await db
      .prepare("SELECT * FROM learning_notes WHERE activity_id = ? ORDER BY updated_at DESC, id DESC")
      .bind(activityId)
      .all<NoteRow>();
    return result.results.map(mapNoteRow);
  },

  async findNote(db: D1Database, activityId: number, noteId: number): Promise<NoteRow | null> {
    return db
      .prepare("SELECT * FROM learning_notes WHERE id = ? AND activity_id = ?")
      .bind(noteId, activityId)
      .first<NoteRow>();
  },

  async createNote(
    db: D1Database,
    activityId: number,
    userId: number,
    data: NoteWrite,
    now: string,
  ): Promise<number> {
    const result = await db
      .prepare(
        `INSERT INTO learning_notes (activity_id, user_id, title, content, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(activityId, userId, data.title, data.content, now, now)
      .run();
    return Number(result.meta.last_row_id);
  },

  async updateNote(db: D1Database, noteId: number, data: NoteWrite, now: string): Promise<void> {
    await db
      .prepare("UPDATE learning_notes SET title = ?, content = ?, updated_at = ? WHERE id = ?")
      .bind(data.title, data.content, now, noteId)
      .run();
  },

  async removeNote(db: D1Database, activityId: number, noteId: number): Promise<boolean> {
    const result = await db
      .prepare("DELETE FROM learning_notes WHERE id = ? AND activity_id = ?")
      .bind(noteId, activityId)
      .run();
    return result.meta.changes > 0;
  },

  async listEvidences(db: D1Database, activityId: number): Promise<LearningEvidence[]> {
    const result = await db
      .prepare("SELECT * FROM learning_evidences WHERE activity_id = ? ORDER BY created_at DESC, id DESC")
      .bind(activityId)
      .all<EvidenceRow>();
    return result.results.map(mapEvidenceRow);
  },

  async findEvidence(db: D1Database, activityId: number, evidenceId: number): Promise<EvidenceRow | null> {
    return db
      .prepare("SELECT * FROM learning_evidences WHERE id = ? AND activity_id = ?")
      .bind(evidenceId, activityId)
      .first<EvidenceRow>();
  },

  async createEvidence(
    db: D1Database,
    activityId: number,
    userId: number,
    data: EvidenceWrite,
    now: string,
  ): Promise<number> {
    const result = await db
      .prepare(
        `INSERT INTO learning_evidences (activity_id, user_id, type, title, url, file_key, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(activityId, userId, data.type, data.title, data.url, data.fileKey, now)
      .run();
    return Number(result.meta.last_row_id);
  },

  async removeEvidence(db: D1Database, activityId: number, evidenceId: number): Promise<boolean> {
    const result = await db
      .prepare("DELETE FROM learning_evidences WHERE id = ? AND activity_id = ?")
      .bind(evidenceId, activityId)
      .run();
    return result.meta.changes > 0;
  },

  async countByStatus(db: D1Database, userId: number): Promise<Record<string, number>> {
    const result = await db
      .prepare("SELECT status, COUNT(*) AS count FROM learning_activities WHERE user_id = ? GROUP BY status")
      .bind(userId)
      .all<{ status: string; count: number }>();
    const counts: Record<string, number> = {};
    for (const row of result.results) counts[row.status] = row.count;
    return counts;
  },

  async countByUser(db: D1Database, userId: number): Promise<number> {
    const row = await db
      .prepare("SELECT COUNT(*) AS count FROM learning_activities WHERE user_id = ?")
      .bind(userId)
      .first<{ count: number }>();
    return row?.count ?? 0;
  },

  async recentByUser(db: D1Database, userId: number, limit = 5): Promise<ActivityRow[]> {
    const result = await db
      .prepare(
        "SELECT * FROM learning_activities WHERE user_id = ? ORDER BY updated_at DESC, id DESC LIMIT ?",
      )
      .bind(userId, limit)
      .all<ActivityRow>();
    return result.results;
  },
};
