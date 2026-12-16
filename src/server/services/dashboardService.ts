import type { DashboardSummary, PortfolioVisibility } from "../../shared/types";
import { nowIso } from "../helpers/date";
import { educationRepository } from "../repositories/educationRepository";
import { experienceRepository } from "../repositories/experienceRepository";
import { learningRepository } from "../repositories/learningRepository";
import { portfolioRepository } from "../repositories/portfolioRepository";
import { profileRepository } from "../repositories/profileRepository";
import { projectRepository } from "../repositories/projectRepository";
import { skillRepository } from "../repositories/skillRepository";

export const dashboardService = {
  async getSummary(db: D1Database, userId: number): Promise<DashboardSummary> {
    const [
      profileRow,
      skillCount,
      educationCount,
      experienceCount,
      learningTotal,
      learningByStatus,
      projectsByStatus,
      projectsCompleted,
      tasksOpen,
      recentLearning,
      recentProjects,
      portfolioRow,
    ] = await Promise.all([
      profileRepository.ensureForUser(db, userId),
      skillRepository.countByUser(db, userId),
      educationRepository.countByUser(db, userId),
      experienceRepository.countByUser(db, userId),
      learningRepository.countByUser(db, userId),
      learningRepository.countByStatus(db, userId),
      projectRepository.countByStatus(db, userId),
      projectRepository.countCompleted(db, userId),
      projectRepository.countOpenTasks(db, userId),
      learningRepository.recentByUser(db, userId, 5),
      projectRepository.recentByUser(db, userId, 5),
      portfolioRepository.ensureForUser(db, userId, nowIso()),
    ]);

    const projectsTotal = Object.values(projectsByStatus).reduce((sum, value) => sum + value, 0);

    return {
      hasOwner: true,
      profile: {
        fullName: profileRow.full_name,
        headline: profileRow.headline,
        photoUrl: profileRow.photo_url,
      },
      counts: {
        skills: skillCount,
        educations: educationCount,
        experiences: experienceCount,
        learningTotal,
        learningByStatus,
        projectsTotal,
        projectsByStatus,
        projectsCompleted,
        tasksOpen,
      },
      recentLearning: recentLearning.map((row) => ({
        id: row.id,
        title: row.title,
        status: row.status,
        category: row.category,
        updatedAt: row.updated_at,
      })),
      recentProjects: recentProjects.map((row) => ({
        id: row.id,
        name: row.name,
        status: row.status,
        updatedAt: row.updated_at,
      })),
      portfolio: {
        slug: portfolioRow.slug,
        visibility: (portfolioRow.visibility === "public" ? "public" : "private") as PortfolioVisibility,
        publishedAt: portfolioRow.published_at,
        title: portfolioRow.title,
      },
    };
  },
};
