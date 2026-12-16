import type {
  Project,
  ProjectDocumentation,
  ProjectResource,
  ProjectTask,
  Skill,
  TaskStats,
} from "../../shared/types";

export interface ProjectRow {
  id: number;
  user_id: number;
  name: string;
  description: string | null;
  objective: string | null;
  category: string | null;
  project_type: string;
  difficulty: string | null;
  status: string;
  start_date: string | null;
  target_date: string | null;
  completed_date: string | null;
  repository_url: string | null;
  demo_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectWrite {
  name: string;
  description: string | null;
  objective: string | null;
  category: string | null;
  projectType: string;
  difficulty: string | null;
  status: string;
  startDate: string | null;
  targetDate: string | null;
  completedDate: string | null;
  repositoryUrl: string | null;
  demoUrl: string | null;
}

export interface TaskRow {
  id: number;
  project_id: number;
  user_id: number;
  title: string;
  description: string | null;
  priority: string;
  status: string;
  deadline: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskWrite {
  title: string;
  description: string | null;
  priority: string;
  status: string;
  deadline: string | null;
  completedAt: string | null;
}

export interface DocumentationRow {
  id: number;
  project_id: number;
  user_id: number;
  problem_statement: string | null;
  solution: string | null;
  challenges: string | null;
  results: string | null;
  lessons_learned: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentationWrite {
  problemStatement: string | null;
  solution: string | null;
  challenges: string | null;
  results: string | null;
  lessonsLearned: string | null;
}

export interface ResourceRow {
  id: number;
  project_id: number;
  user_id: number;
  type: string;
  title: string | null;
  url: string | null;
  description: string | null;
  file_key: string | null;
  created_at: string;
}

export interface ResourceWrite {
  type: string;
  title: string | null;
  url: string | null;
  description: string | null;
  fileKey: string | null;
}

export interface ProjectListOptions {
  page: number;
  pageSize: number;
  search: string;
  status: string;
  type: string;
}

export function emptyTaskStats(): TaskStats {
  return { total: 0, todo: 0, inProgress: 0, done: 0 };
}

export function mapProjectRow(row: ProjectRow, skills: Skill[] = [], taskStats = emptyTaskStats()): Project {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    objective: row.objective,
    category: row.category,
    projectType: row.project_type,
    difficulty: row.difficulty,
    status: row.status,
    startDate: row.start_date,
    targetDate: row.target_date,
    completedDate: row.completed_date,
    repositoryUrl: row.repository_url,
    demoUrl: row.demo_url,
    skills,
    taskStats,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function projectRowToWrite(row: ProjectRow): ProjectWrite {
  return {
    name: row.name,
    description: row.description,
    objective: row.objective,
    category: row.category,
    projectType: row.project_type,
    difficulty: row.difficulty,
    status: row.status,
    startDate: row.start_date,
    targetDate: row.target_date,
    completedDate: row.completed_date,
    repositoryUrl: row.repository_url,
    demoUrl: row.demo_url,
  };
}

export function mapTaskRow(row: TaskRow): ProjectTask {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    deadline: row.deadline,
    completedAt: row.completed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function taskRowToWrite(row: TaskRow): TaskWrite {
  return {
    title: row.title,
    description: row.description,
    priority: row.priority,
    status: row.status,
    deadline: row.deadline,
    completedAt: row.completed_at,
  };
}

export function mapDocumentationRow(row: DocumentationRow): ProjectDocumentation {
  return {
    id: row.id,
    projectId: row.project_id,
    problemStatement: row.problem_statement,
    solution: row.solution,
    challenges: row.challenges,
    results: row.results,
    lessonsLearned: row.lessons_learned,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapResourceRow(row: ResourceRow): ProjectResource {
  return {
    id: row.id,
    projectId: row.project_id,
    type: row.type,
    title: row.title,
    url: row.url,
    description: row.description,
    fileKey: row.file_key,
    createdAt: row.created_at,
  };
}

function escapeLike(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

function buildFilters(userId: number, opts: Pick<ProjectListOptions, "search" | "status" | "type">) {
  const clauses = ["user_id = ?"];
  const params: (string | number)[] = [userId];
  if (opts.status) {
    clauses.push("status = ?");
    params.push(opts.status);
  }
  if (opts.type) {
    clauses.push("project_type = ?");
    params.push(opts.type);
  }
  if (opts.search) {
    const pattern = `%${escapeLike(opts.search)}%`;
    clauses.push(
      "(name LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\' OR category LIKE ? ESCAPE '\\')",
    );
    params.push(pattern, pattern, pattern);
  }
  return { where: clauses.join(" AND "), params };
}

export const projectRepository = {
  async listByUser(
    db: D1Database,
    userId: number,
    opts: ProjectListOptions,
  ): Promise<{ rows: ProjectRow[]; total: number }> {
    const { where, params } = buildFilters(userId, opts);
    const totalRow = await db
      .prepare(`SELECT COUNT(*) AS count FROM projects WHERE ${where}`)
      .bind(...params)
      .first<{ count: number }>();
    const offset = (opts.page - 1) * opts.pageSize;
    const result = await db
      .prepare(
        `SELECT * FROM projects WHERE ${where}
         ORDER BY updated_at DESC, id DESC LIMIT ? OFFSET ?`,
      )
      .bind(...params, opts.pageSize, offset)
      .all<ProjectRow>();
    return { rows: result.results, total: totalRow?.count ?? 0 };
  },

  async findById(db: D1Database, userId: number, id: number): Promise<ProjectRow | null> {
    return db
      .prepare("SELECT * FROM projects WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .first<ProjectRow>();
  },

  async create(db: D1Database, userId: number, data: ProjectWrite, now: string): Promise<number> {
    const result = await db
      .prepare(
        `INSERT INTO projects
          (user_id, name, description, objective, category, project_type, difficulty, status,
           start_date, target_date, completed_date, repository_url, demo_url, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        userId,
        data.name,
        data.description,
        data.objective,
        data.category,
        data.projectType,
        data.difficulty,
        data.status,
        data.startDate,
        data.targetDate,
        data.completedDate,
        data.repositoryUrl,
        data.demoUrl,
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
    data: ProjectWrite,
    now: string,
  ): Promise<void> {
    await db
      .prepare(
        `UPDATE projects
         SET name = ?, description = ?, objective = ?, category = ?, project_type = ?,
             difficulty = ?, status = ?, start_date = ?, target_date = ?, completed_date = ?,
             repository_url = ?, demo_url = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
      )
      .bind(
        data.name,
        data.description,
        data.objective,
        data.category,
        data.projectType,
        data.difficulty,
        data.status,
        data.startDate,
        data.targetDate,
        data.completedDate,
        data.repositoryUrl,
        data.demoUrl,
        now,
        id,
        userId,
      )
      .run();
  },

  async remove(db: D1Database, userId: number, id: number): Promise<boolean> {
    const result = await db
      .prepare("DELETE FROM projects WHERE id = ? AND user_id = ?")
      .bind(id, userId)
      .run();
    return result.meta.changes > 0;
  },

  async findOwnedSummaries(
    db: D1Database,
    userId: number,
    ids: number[],
  ): Promise<Array<{ id: number; status: string }>> {
    if (ids.length === 0) return [];
    const unique = [...new Set(ids)];
    const placeholders = unique.map(() => "?").join(", ");
    const result = await db
      .prepare(`SELECT id, status FROM projects WHERE user_id = ? AND id IN (${placeholders})`)
      .bind(userId, ...unique)
      .all<{ id: number; status: string }>();
    return result.results;
  },

  async replaceSkills(db: D1Database, projectId: number, skillIds: number[]): Promise<void> {
    const statements: D1PreparedStatement[] = [
      db.prepare("DELETE FROM project_skills WHERE project_id = ?").bind(projectId),
    ];
    for (const skillId of skillIds) {
      statements.push(
        db
          .prepare("INSERT OR IGNORE INTO project_skills (project_id, user_skill_id) VALUES (?, ?)")
          .bind(projectId, skillId),
      );
    }
    await db.batch(statements);
  },

  async taskStatsForProjects(
    db: D1Database,
    projectIds: number[],
  ): Promise<Map<number, TaskStats>> {
    const map = new Map<number, TaskStats>();
    if (projectIds.length === 0) return map;
    const placeholders = projectIds.map(() => "?").join(", ");
    const result = await db
      .prepare(
        `SELECT project_id,
                COUNT(*) AS total,
                SUM(CASE WHEN status = 'Todo' THEN 1 ELSE 0 END) AS todo,
                SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress,
                SUM(CASE WHEN status = 'Done' THEN 1 ELSE 0 END) AS done
         FROM project_tasks WHERE project_id IN (${placeholders})
         GROUP BY project_id`,
      )
      .bind(...projectIds)
      .all<{ project_id: number; total: number; todo: number; in_progress: number; done: number }>();
    for (const row of result.results) {
      map.set(row.project_id, {
        total: row.total,
        todo: row.todo ?? 0,
        inProgress: row.in_progress ?? 0,
        done: row.done ?? 0,
      });
    }
    return map;
  },

  async listTasks(db: D1Database, projectId: number): Promise<ProjectTask[]> {
    const result = await db
      .prepare(
        `SELECT * FROM project_tasks WHERE project_id = ?
         ORDER BY CASE status WHEN 'In Progress' THEN 0 WHEN 'Todo' THEN 1 ELSE 2 END,
                  CASE priority WHEN 'High' THEN 0 WHEN 'Medium' THEN 1 ELSE 2 END,
                  id ASC`,
      )
      .bind(projectId)
      .all<TaskRow>();
    return result.results.map(mapTaskRow);
  },

  async findTask(db: D1Database, projectId: number, taskId: number): Promise<TaskRow | null> {
    return db
      .prepare("SELECT * FROM project_tasks WHERE id = ? AND project_id = ?")
      .bind(taskId, projectId)
      .first<TaskRow>();
  },

  async createTask(
    db: D1Database,
    projectId: number,
    userId: number,
    data: TaskWrite,
    now: string,
  ): Promise<number> {
    const result = await db
      .prepare(
        `INSERT INTO project_tasks
          (project_id, user_id, title, description, priority, status, deadline, completed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        projectId,
        userId,
        data.title,
        data.description,
        data.priority,
        data.status,
        data.deadline,
        data.completedAt,
        now,
        now,
      )
      .run();
    return Number(result.meta.last_row_id);
  },

  async updateTask(db: D1Database, taskId: number, data: TaskWrite, now: string): Promise<void> {
    await db
      .prepare(
        `UPDATE project_tasks
         SET title = ?, description = ?, priority = ?, status = ?, deadline = ?, completed_at = ?, updated_at = ?
         WHERE id = ?`,
      )
      .bind(
        data.title,
        data.description,
        data.priority,
        data.status,
        data.deadline,
        data.completedAt,
        now,
        taskId,
      )
      .run();
  },

  async removeTask(db: D1Database, projectId: number, taskId: number): Promise<boolean> {
    const result = await db
      .prepare("DELETE FROM project_tasks WHERE id = ? AND project_id = ?")
      .bind(taskId, projectId)
      .run();
    return result.meta.changes > 0;
  },

  async getDocumentation(db: D1Database, projectId: number): Promise<DocumentationRow | null> {
    return db
      .prepare("SELECT * FROM project_documentations WHERE project_id = ?")
      .bind(projectId)
      .first<DocumentationRow>();
  },

  async upsertDocumentation(
    db: D1Database,
    projectId: number,
    userId: number,
    data: DocumentationWrite,
    now: string,
  ): Promise<void> {
    await db
      .prepare(
        `INSERT INTO project_documentations
          (project_id, user_id, problem_statement, solution, challenges, results, lessons_learned, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(project_id) DO UPDATE SET
           problem_statement = excluded.problem_statement,
           solution = excluded.solution,
           challenges = excluded.challenges,
           results = excluded.results,
           lessons_learned = excluded.lessons_learned,
           updated_at = excluded.updated_at`,
      )
      .bind(
        projectId,
        userId,
        data.problemStatement,
        data.solution,
        data.challenges,
        data.results,
        data.lessonsLearned,
        now,
        now,
      )
      .run();
  },

  async listResources(db: D1Database, projectId: number): Promise<ProjectResource[]> {
    const result = await db
      .prepare("SELECT * FROM project_resources WHERE project_id = ? ORDER BY created_at DESC, id DESC")
      .bind(projectId)
      .all<ResourceRow>();
    return result.results.map(mapResourceRow);
  },

  async listPublicResources(db: D1Database, projectId: number): Promise<ProjectResource[]> {
    const result = await db
      .prepare(
        `SELECT * FROM project_resources
         WHERE project_id = ? AND url IS NOT NULL AND file_key IS NULL
         ORDER BY created_at DESC, id DESC`,
      )
      .bind(projectId)
      .all<ResourceRow>();
    return result.results.map(mapResourceRow);
  },

  async findResource(db: D1Database, projectId: number, resourceId: number): Promise<ResourceRow | null> {
    return db
      .prepare("SELECT * FROM project_resources WHERE id = ? AND project_id = ?")
      .bind(resourceId, projectId)
      .first<ResourceRow>();
  },

  async createResource(
    db: D1Database,
    projectId: number,
    userId: number,
    data: ResourceWrite,
    now: string,
  ): Promise<number> {
    const result = await db
      .prepare(
        `INSERT INTO project_resources (project_id, user_id, type, title, url, description, file_key, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(projectId, userId, data.type, data.title, data.url, data.description, data.fileKey, now)
      .run();
    return Number(result.meta.last_row_id);
  },

  async updateResource(db: D1Database, resourceId: number, data: ResourceWrite): Promise<void> {
    await db
      .prepare(
        `UPDATE project_resources SET type = ?, title = ?, url = ?, description = ?, file_key = ? WHERE id = ?`,
      )
      .bind(data.type, data.title, data.url, data.description, data.fileKey, resourceId)
      .run();
  },

  async removeResource(db: D1Database, projectId: number, resourceId: number): Promise<boolean> {
    const result = await db
      .prepare("DELETE FROM project_resources WHERE id = ? AND project_id = ?")
      .bind(resourceId, projectId)
      .run();
    return result.meta.changes > 0;
  },

  async countByStatus(db: D1Database, userId: number): Promise<Record<string, number>> {
    const result = await db
      .prepare("SELECT status, COUNT(*) AS count FROM projects WHERE user_id = ? GROUP BY status")
      .bind(userId)
      .all<{ status: string; count: number }>();
    const counts: Record<string, number> = {};
    for (const row of result.results) counts[row.status] = row.count;
    return counts;
  },

  async countCompleted(db: D1Database, userId: number): Promise<number> {
    const row = await db
      .prepare("SELECT COUNT(*) AS count FROM projects WHERE user_id = ? AND status = 'Completed'")
      .bind(userId)
      .first<{ count: number }>();
    return row?.count ?? 0;
  },

  async countOpenTasks(db: D1Database, userId: number): Promise<number> {
    const row = await db
      .prepare("SELECT COUNT(*) AS count FROM project_tasks WHERE user_id = ? AND status != 'Done'")
      .bind(userId)
      .first<{ count: number }>();
    return row?.count ?? 0;
  },

  async recentByUser(db: D1Database, userId: number, limit = 5): Promise<ProjectRow[]> {
    const result = await db
      .prepare("SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC, id DESC LIMIT ?")
      .bind(userId, limit)
      .all<ProjectRow>();
    return result.results;
  },
};
