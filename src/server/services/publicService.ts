import type {
  PublicPortfolio,
  PublicProjectCard,
  PublicProjectDetail,
} from "../../shared/types";
import { nowIso } from "../helpers/date";
import { notFound } from "../helpers/errors";
import {
  parseSectionOrder,
  parseSections,
  portfolioRepository,
  type PortfolioRow,
} from "../repositories/portfolioRepository";
import type { ProjectRow } from "../repositories/projectRepository";
import { projectRepository } from "../repositories/projectRepository";
import { profileRepository } from "../repositories/profileRepository";

function pickDescription(customDescription: string | null, fallback: string | null): string | null {
  if (customDescription && customDescription.trim() !== "") return customDescription;
  return fallback;
}

function toPublicProjectCard(
  customDescription: string | null,
  row: ProjectRow,
  technologies: string[],
): PublicProjectCard {
  return {
    id: row.id,
    name: row.name,
    description: pickDescription(customDescription, row.description),
    category: row.category,
    projectType: row.project_type,
    difficulty: row.difficulty,
    completedDate: row.completed_date,
    technologies,
    repositoryUrl: row.repository_url,
    demoUrl: row.demo_url,
  };
}

async function buildPublicPortfolio(db: D1Database, row: PortfolioRow): Promise<PublicPortfolio> {
  const sections = parseSections(row.sections);
  const order = parseSectionOrder(row.section_order);

  const [profileRow, educations, skills, experiences, projectRows] = await Promise.all([
    profileRepository.findByUser(db, row.user_id),
    portfolioRepository.listPublicEducationRows(db, row.id),
    portfolioRepository.listPublicSkillRows(db, row.id),
    portfolioRepository.listPublicExperienceRows(db, row.id),
    portfolioRepository.listPublicProjects(db, row.id),
  ]);

  const techMap = await portfolioRepository.technologyNamesForProjects(
    db,
    projectRows.map((item) => item.project.id),
  );

  const projects = projectRows.map((item) =>
    toPublicProjectCard(item.selection, item.project, techMap.get(item.project.id) ?? []),
  );

  return {
    title: row.title,
    headline: row.headline,
    about: row.about,
    slug: row.slug,
    publishedAt: row.published_at,
    sections,
    sectionOrder: order,
    profile:
      sections.profile && profileRow
        ? {
            fullName: profileRow.full_name,
            photoUrl: profileRow.photo_url,
            location: profileRow.location,
            headline: profileRow.headline,
            bio: profileRow.bio,
            githubUrl: profileRow.github_url,
            linkedinUrl: profileRow.linkedin_url,
            websiteUrl: profileRow.website_url,
          }
        : null,
    educations: sections.education ? educations : [],
    skills: sections.skills ? skills : [],
    experiences: sections.experience ? experiences : [],
    projects: sections.projects ? projects : [],
  };
}

export const publicService = {
  async getPortfolioBySlug(db: D1Database, slug: string): Promise<PublicPortfolio> {
    const row = await portfolioRepository.findPublicPortfolio(db, slug);
    if (!row) throw notFound("Portofolio tidak ditemukan atau tidak dipublikasikan.");
    return buildPublicPortfolio(db, row);
  },

  async getPreview(db: D1Database, userId: number): Promise<PublicPortfolio> {
    const row = await portfolioRepository.ensureForUser(db, userId, nowIso());
    return buildPublicPortfolio(db, row);
  },

  async getProject(
    db: D1Database,
    slug: string,
    projectId: number,
  ): Promise<PublicProjectDetail> {
    const portfolio = await portfolioRepository.findPublicPortfolio(db, slug);
    if (!portfolio) throw notFound("Portofolio tidak ditemukan atau tidak dipublikasikan.");

    const sections = parseSections(portfolio.sections);
    if (!sections.projects) throw notFound("Proyek tidak ditemukan.");

    const found = await portfolioRepository.findPublicProjectRow(db, portfolio.id, projectId);
    if (!found) throw notFound("Proyek tidak ditemukan.");

    const [techMap, documentation, resources] = await Promise.all([
      portfolioRepository.technologyNamesForProjects(db, [projectId]),
      projectRepository.getDocumentation(db, projectId),
      projectRepository.listPublicResources(db, projectId),
    ]);

    const base = toPublicProjectCard(
      found.selection,
      found.project,
      techMap.get(projectId) ?? [],
    );

    return {
      ...base,
      objective: found.project.objective,
      documentation: documentation
        ? {
            problemStatement: documentation.problem_statement,
            solution: documentation.solution,
            challenges: documentation.challenges,
            results: documentation.results,
            lessonsLearned: documentation.lessons_learned,
          }
        : null,
      resources: resources
        .filter((resource) => resource.url !== null)
        .map((resource) => ({
          type: resource.type,
          title: resource.title,
          url: resource.url as string,
          description: resource.description,
        })),
    };
  },
};
