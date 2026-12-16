import type {
  PortfolioSection,
  PortfolioVisibility,
  PublicEducation,
  PublicExperience,
  PublicSkill,
} from "../../shared/types";
import { PORTFOLIO_SECTIONS } from "../../shared/types";
import type { EducationRow } from "./educationRepository";
import type { ExperienceRow } from "./experienceRepository";
import type { ProjectRow } from "./projectRepository";

export interface PortfolioRow {
  id: number;
  user_id: number;
  title: string;
  headline: string | null;
  about: string | null;
  slug: string;
  visibility: string;
  published_at: string | null;
  sections: string;
  section_order: string;
  created_at: string;
  updated_at: string;
}

export interface PortfolioProjectRow {
  project_id: number;
  custom_description: string | null;
  sort_order: number;
  project_name: string;
  project_status: string;
}

export interface PortfolioBaseWrite {
  title: string;
  headline: string | null;
  about: string | null;
  slug: string;
}

export interface PortfolioProjectInput {
  projectId: number;
  customDescription: string | null;
  sortOrder: number;
}

export function defaultSections(): Record<PortfolioSection, boolean> {
  return { profile: true, education: true, skills: true, experience: true, projects: true };
}

export function defaultSectionOrder(): PortfolioSection[] {
  return [...PORTFOLIO_SECTIONS];
}

export function parseSections(raw: string): Record<PortfolioSection, boolean> {
  const base = defaultSections();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object") {
      for (const key of PORTFOLIO_SECTIONS) {
        const value = (parsed as Record<string, unknown>)[key];
        if (typeof value === "boolean") base[key] = value;
      }
    }
  } catch {
    // Keep defaults when stored JSON is malformed.
  }
  return base;
}

export function parseSectionOrder(raw: string): PortfolioSection[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const seen = new Set<string>();
      const order: PortfolioSection[] = [];
      for (const item of parsed) {
        if (typeof item === "string" && (PORTFOLIO_SECTIONS as readonly string[]).includes(item) && !seen.has(item)) {
          seen.add(item);
          order.push(item as PortfolioSection);
        }
      }
      for (const key of PORTFOLIO_SECTIONS) {
        if (!seen.has(key)) order.push(key);
      }
      return order;
    }
  } catch {
    // Fall through to default order.
  }
  return defaultSectionOrder();
}

export const portfolioRepository = {
  async findByUser(db: D1Database, userId: number): Promise<PortfolioRow | null> {
    return db.prepare("SELECT * FROM portfolios WHERE user_id = ?").bind(userId).first<PortfolioRow>();
  },

  async ensureForUser(db: D1Database, userId: number, now: string): Promise<PortfolioRow> {
    const existing = await this.findByUser(db, userId);
    if (existing) return existing;
    await db
      .prepare(
        "INSERT OR IGNORE INTO portfolios (user_id, title, slug, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
      )
      .bind(userId, "My Portfolio", `portfolio-${userId}`, now, now)
      .run();
    const created = await this.findByUser(db, userId);
    if (!created) throw new Error("Failed to create portfolio row");
    return created;
  },

  async findBySlug(
    db: D1Database,
    slug: string,
  ): Promise<{ id: number; user_id: number } | null> {
    return db
      .prepare("SELECT id, user_id FROM portfolios WHERE slug = ?")
      .bind(slug)
      .first<{ id: number; user_id: number }>();
  },

  async updateBase(
    db: D1Database,
    portfolioId: number,
    data: PortfolioBaseWrite,
    now: string,
  ): Promise<void> {
    await db
      .prepare(
        `UPDATE portfolios SET title = ?, headline = ?, about = ?, slug = ?, updated_at = ?
         WHERE id = ?`,
      )
      .bind(data.title, data.headline, data.about, data.slug, now, portfolioId)
      .run();
  },

  async updateSections(
    db: D1Database,
    portfolioId: number,
    sections: Record<PortfolioSection, boolean>,
    order: PortfolioSection[],
    now: string,
  ): Promise<void> {
    await db
      .prepare("UPDATE portfolios SET sections = ?, section_order = ?, updated_at = ? WHERE id = ?")
      .bind(JSON.stringify(sections), JSON.stringify(order), now, portfolioId)
      .run();
  },

  async setVisibility(
    db: D1Database,
    portfolioId: number,
    visibility: PortfolioVisibility,
    publishedAt: string | null,
    now: string,
  ): Promise<void> {
    await db
      .prepare(
        "UPDATE portfolios SET visibility = ?, published_at = ?, updated_at = ? WHERE id = ?",
      )
      .bind(visibility, publishedAt, now, portfolioId)
      .run();
  },

  async replaceSkills(db: D1Database, portfolioId: number, skillIds: number[]): Promise<void> {
    const statements: D1PreparedStatement[] = [
      db.prepare("DELETE FROM portfolio_skills WHERE portfolio_id = ?").bind(portfolioId),
    ];
    skillIds.forEach((skillId, index) => {
      statements.push(
        db
          .prepare(
            "INSERT OR IGNORE INTO portfolio_skills (portfolio_id, user_skill_id, sort_order) VALUES (?, ?, ?)",
          )
          .bind(portfolioId, skillId, index),
      );
    });
    await db.batch(statements);
  },

  async replaceExperiences(
    db: D1Database,
    portfolioId: number,
    experienceIds: number[],
  ): Promise<void> {
    const statements: D1PreparedStatement[] = [
      db.prepare("DELETE FROM portfolio_experiences WHERE portfolio_id = ?").bind(portfolioId),
    ];
    experienceIds.forEach((experienceId, index) => {
      statements.push(
        db
          .prepare(
            "INSERT OR IGNORE INTO portfolio_experiences (portfolio_id, experience_id, sort_order) VALUES (?, ?, ?)",
          )
          .bind(portfolioId, experienceId, index),
      );
    });
    await db.batch(statements);
  },

  async replaceEducations(
    db: D1Database,
    portfolioId: number,
    educationIds: number[],
  ): Promise<void> {
    const statements: D1PreparedStatement[] = [
      db.prepare("DELETE FROM portfolio_educations WHERE portfolio_id = ?").bind(portfolioId),
    ];
    educationIds.forEach((educationId, index) => {
      statements.push(
        db
          .prepare(
            "INSERT OR IGNORE INTO portfolio_educations (portfolio_id, education_id, sort_order) VALUES (?, ?, ?)",
          )
          .bind(portfolioId, educationId, index),
      );
    });
    await db.batch(statements);
  },

  async replaceProjects(
    db: D1Database,
    portfolioId: number,
    projects: PortfolioProjectInput[],
  ): Promise<void> {
    const statements: D1PreparedStatement[] = [
      db.prepare("DELETE FROM portfolio_projects WHERE portfolio_id = ?").bind(portfolioId),
    ];
    projects.forEach((item, index) => {
      statements.push(
        db
          .prepare(
            "INSERT OR IGNORE INTO portfolio_projects (portfolio_id, project_id, custom_description, sort_order) VALUES (?, ?, ?, ?)",
          )
          .bind(portfolioId, item.projectId, item.customDescription, item.sortOrder ?? index),
      );
    });
    await db.batch(statements);
  },

  async getSelectionIds(db: D1Database, portfolioId: number): Promise<{
    skillIds: number[];
    experienceIds: number[];
    educationIds: number[];
    projects: PortfolioProjectRow[];
  }> {
    const [skills, experiences, educations, projects] = await Promise.all([
      db
        .prepare("SELECT user_skill_id FROM portfolio_skills WHERE portfolio_id = ? ORDER BY sort_order ASC, user_skill_id ASC")
        .bind(portfolioId)
        .all<{ user_skill_id: number }>(),
      db
        .prepare("SELECT experience_id FROM portfolio_experiences WHERE portfolio_id = ? ORDER BY sort_order ASC, experience_id ASC")
        .bind(portfolioId)
        .all<{ experience_id: number }>(),
      db
        .prepare("SELECT education_id FROM portfolio_educations WHERE portfolio_id = ? ORDER BY sort_order ASC, education_id ASC")
        .bind(portfolioId)
        .all<{ education_id: number }>(),
      db
        .prepare(
          `SELECT pp.project_id, pp.custom_description, pp.sort_order, p.name AS project_name, p.status AS project_status
           FROM portfolio_projects pp
           JOIN projects p ON p.id = pp.project_id
           WHERE pp.portfolio_id = ?
           ORDER BY pp.sort_order ASC, pp.project_id ASC`,
        )
        .bind(portfolioId)
        .all<PortfolioProjectRow>(),
    ]);
    return {
      skillIds: skills.results.map((row) => row.user_skill_id),
      experienceIds: experiences.results.map((row) => row.experience_id),
      educationIds: educations.results.map((row) => row.education_id),
      projects: projects.results,
    };
  },

  async removeProjectSelections(db: D1Database, projectId: number): Promise<void> {
    await db.prepare("DELETE FROM portfolio_projects WHERE project_id = ?").bind(projectId).run();
  },

  async pruneNonCompletedProjects(db: D1Database, portfolioId: number): Promise<void> {
    await db
      .prepare(
        `DELETE FROM portfolio_projects
         WHERE portfolio_id = ?
           AND project_id IN (SELECT id FROM projects WHERE status != 'Completed')`,
      )
      .bind(portfolioId)
      .run();
  },

  async findPublicPortfolio(db: D1Database, slug: string): Promise<PortfolioRow | null> {
    return db
      .prepare(
        "SELECT * FROM portfolios WHERE slug = ? AND visibility = 'public' AND published_at IS NOT NULL",
      )
      .bind(slug)
      .first<PortfolioRow>();
  },

  async listPublicEducationRows(db: D1Database, portfolioId: number): Promise<PublicEducation[]> {
    const result = await db
      .prepare(
        `SELECT e.institution, e.level, e.major, e.start_year, e.end_year, e.status, e.description
         FROM portfolio_educations pe
         JOIN educations e ON e.id = pe.education_id
         WHERE pe.portfolio_id = ?
         ORDER BY pe.sort_order ASC, e.id ASC`,
      )
      .bind(portfolioId)
      .all<Pick<EducationRow, "institution" | "level" | "major" | "start_year" | "end_year" | "status" | "description">>();
    return result.results.map((row) => ({
      institution: row.institution,
      level: row.level,
      major: row.major,
      startYear: row.start_year,
      endYear: row.end_year,
      status: row.status,
      description: row.description,
    }));
  },

  async listPublicExperienceRows(db: D1Database, portfolioId: number): Promise<PublicExperience[]> {
    const result = await db
      .prepare(
        `SELECT x.organization, x.position, x.type, x.start_date, x.end_date, x.description, x.achievements
         FROM portfolio_experiences pe
         JOIN experiences x ON x.id = pe.experience_id
         WHERE pe.portfolio_id = ?
         ORDER BY pe.sort_order ASC, x.id ASC`,
      )
      .bind(portfolioId)
      .all<Pick<ExperienceRow, "organization" | "position" | "type" | "start_date" | "end_date" | "description" | "achievements">>();
    return result.results.map((row) => ({
      organization: row.organization,
      position: row.position,
      type: row.type,
      startDate: row.start_date,
      endDate: row.end_date,
      description: row.description,
      achievements: row.achievements,
    }));
  },

  async listPublicSkillRows(db: D1Database, portfolioId: number): Promise<PublicSkill[]> {
    const result = await db
      .prepare(
        `SELECT s.name, s.category, us.level, us.description
         FROM portfolio_skills ps
         JOIN user_skills us ON us.id = ps.user_skill_id
         JOIN skills s ON s.id = us.skill_id
         WHERE ps.portfolio_id = ?
         ORDER BY ps.sort_order ASC, s.name COLLATE NOCASE ASC`,
      )
      .bind(portfolioId)
      .all<{ name: string; category: string | null; level: string; description: string | null }>();
    return result.results.map((row) => ({
      name: row.name,
      category: row.category,
      level: row.level,
      description: row.description,
    }));
  },

  async listPublicProjects(
    db: D1Database,
    portfolioId: number,
  ): Promise<Array<{ selection: string | null; project: ProjectRow }>> {
    const result = await db
      .prepare(
        `SELECT pp.custom_description AS selection_description, p.*
         FROM portfolio_projects pp
         JOIN projects p ON p.id = pp.project_id
         WHERE pp.portfolio_id = ? AND p.status = 'Completed'
         ORDER BY pp.sort_order ASC, p.id ASC`,
      )
      .bind(portfolioId)
      .all<ProjectRow & { selection_description: string | null }>();
    return result.results.map((row) => ({
      selection: row.selection_description,
      project: row,
    }));
  },

  async findPublicProjectRow(
    db: D1Database,
    portfolioId: number,
    projectId: number,
  ): Promise<{ selection: string | null; project: ProjectRow } | null> {
    const row = await db
      .prepare(
        `SELECT pp.custom_description AS selection_description, p.*
         FROM portfolio_projects pp
         JOIN projects p ON p.id = pp.project_id
         WHERE pp.portfolio_id = ? AND pp.project_id = ? AND p.status = 'Completed'`,
      )
      .bind(portfolioId, projectId)
      .first<ProjectRow & { selection_description: string | null }>();
    if (!row) return null;
    return { selection: row.selection_description, project: row };
  },

  async technologyNamesForProjects(
    db: D1Database,
    projectIds: number[],
  ): Promise<Map<number, string[]>> {
    const map = new Map<number, string[]>();
    if (projectIds.length === 0) return map;
    const placeholders = projectIds.map(() => "?").join(", ");
    const result = await db
      .prepare(
        `SELECT ps.project_id, s.name
         FROM project_skills ps
         JOIN user_skills us ON us.id = ps.user_skill_id
         JOIN skills s ON s.id = us.skill_id
         WHERE ps.project_id IN (${placeholders})
         ORDER BY s.name COLLATE NOCASE ASC`,
      )
      .bind(...projectIds)
      .all<{ project_id: number; name: string }>();
    for (const row of result.results) {
      const list = map.get(row.project_id) ?? [];
      list.push(row.name);
      map.set(row.project_id, list);
    }
    return map;
  },
};
