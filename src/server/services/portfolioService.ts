import type { Portfolio, PortfolioSection } from "../../shared/types";
import { PORTFOLIO_SECTIONS, SLUG_PATTERN } from "../../shared/types";
import { nowIso } from "../helpers/date";
import { conflict, unprocessable } from "../helpers/errors";
import { educationRepository } from "../repositories/educationRepository";
import { experienceRepository } from "../repositories/experienceRepository";
import {
  parseSectionOrder,
  parseSections,
  portfolioRepository,
  type PortfolioRow,
} from "../repositories/portfolioRepository";
import { projectRepository } from "../repositories/projectRepository";
import { ensureSkillsOwned } from "./shared";

export interface UpdatePortfolioInput {
  title?: string;
  headline?: string | null;
  about?: string | null;
  slug?: string;
}

export interface SectionFlagsInput {
  profile?: boolean;
  education?: boolean;
  skills?: boolean;
  experience?: boolean;
  projects?: boolean;
}

export interface PortfolioProjectInput {
  projectId: number;
  customDescription?: string | null;
  sortOrder?: number;
}

export interface UpdateSelectionsInput {
  sections?: SectionFlagsInput;
  sectionOrder?: PortfolioSection[];
  skillIds?: number[];
  experienceIds?: number[];
  educationIds?: number[];
  projects?: PortfolioProjectInput[];
}

async function buildPortfolio(db: D1Database, row: PortfolioRow): Promise<Portfolio> {
  const selection = await portfolioRepository.getSelectionIds(db, row.id);
  return {
    id: row.id,
    title: row.title,
    headline: row.headline,
    about: row.about,
    slug: row.slug,
    visibility: row.visibility === "public" ? "public" : "private",
    publishedAt: row.published_at,
    sections: parseSections(row.sections),
    sectionOrder: parseSectionOrder(row.section_order),
    skillIds: selection.skillIds,
    experienceIds: selection.experienceIds,
    educationIds: selection.educationIds,
    projects: selection.projects.map((item) => ({
      projectId: item.project_id,
      projectName: item.project_name,
      projectStatus: item.project_status,
      customDescription: item.custom_description,
      sortOrder: item.sort_order,
    })),
    updatedAt: row.updated_at,
  };
}

export const portfolioService = {
  async getPortfolio(db: D1Database, userId: number): Promise<Portfolio> {
    const row = await portfolioRepository.ensureForUser(db, userId, nowIso());
    return buildPortfolio(db, row);
  },

  async updatePortfolio(
    db: D1Database,
    userId: number,
    input: UpdatePortfolioInput,
  ): Promise<Portfolio> {
    const now = nowIso();
    const row = await portfolioRepository.ensureForUser(db, userId, now);
    const next = {
      title: input.title ?? row.title,
      headline: input.headline !== undefined ? input.headline : row.headline,
      about: input.about !== undefined ? input.about : row.about,
      slug: input.slug ?? row.slug,
    };

    if (next.slug !== row.slug) {
      if (!SLUG_PATTERN.test(next.slug)) {
        throw unprocessable("Slug hanya boleh huruf kecil, angka, dan tanda hubung.", {
          field: "slug",
        });
      }
      const existing = await portfolioRepository.findBySlug(db, next.slug);
      if (existing && existing.id !== row.id) {
        throw conflict("Slug sudah digunakan oleh portofolio lain.", { field: "slug" });
      }
    }

    await portfolioRepository.updateBase(db, row.id, next, now);
    return this.getPortfolio(db, userId);
  },

  async updateSelections(
    db: D1Database,
    userId: number,
    input: UpdateSelectionsInput,
  ): Promise<Portfolio> {
    const now = nowIso();
    const row = await portfolioRepository.ensureForUser(db, userId, now);

    if (input.sectionOrder !== undefined) {
      const isPermutation =
        input.sectionOrder.length === PORTFOLIO_SECTIONS.length &&
        new Set(input.sectionOrder).size === PORTFOLIO_SECTIONS.length &&
        input.sectionOrder.every((section) => PORTFOLIO_SECTIONS.includes(section));
      if (!isPermutation) {
        throw unprocessable("Urutan bagian portofolio tidak valid.", { field: "sectionOrder" });
      }
    }

    if (input.projects !== undefined) {
      const ids = input.projects.map((item) => item.projectId);
      const uniqueIds = [...new Set(ids)];
      if (uniqueIds.length !== ids.length) {
        throw unprocessable("Proyek pada daftar tidak boleh duplikat.", { field: "projects" });
      }
      const summaries = await projectRepository.findOwnedSummaries(db, userId, uniqueIds);
      if (summaries.length !== uniqueIds.length) {
        throw unprocessable("Salah satu proyek tidak ditemukan.", { field: "projects" });
      }
      const notCompleted = summaries
        .filter((item) => item.status !== "Completed")
        .map((item) => item.id);
      if (notCompleted.length > 0) {
        throw unprocessable("Hanya proyek berstatus Completed yang dapat dipilih untuk portofolio.", {
          field: "projects",
          projectIds: notCompleted,
        });
      }
    }

    if (input.skillIds !== undefined) {
      await ensureSkillsOwned(db, userId, input.skillIds);
    }

    if (input.experienceIds !== undefined) {
      const unique = [...new Set(input.experienceIds)];
      const owned = await experienceRepository.findOwnedIds(db, userId, unique);
      if (owned.length !== unique.length) {
        throw unprocessable("Salah satu pengalaman tidak ditemukan.", {
          field: "experienceIds",
        });
      }
    }

    if (input.educationIds !== undefined) {
      const unique = [...new Set(input.educationIds)];
      const owned = await educationRepository.findOwnedIds(db, userId, unique);
      if (owned.length !== unique.length) {
        throw unprocessable("Salah satu pendidikan tidak ditemukan.", { field: "educationIds" });
      }
    }

    if (input.sections !== undefined || input.sectionOrder !== undefined) {
      const nextSections = { ...parseSections(row.sections), ...(input.sections ?? {}) };
      const nextOrder = input.sectionOrder ?? parseSectionOrder(row.section_order);
      await portfolioRepository.updateSections(db, row.id, nextSections, nextOrder, now);
    }

    if (input.skillIds !== undefined) {
      await portfolioRepository.replaceSkills(db, row.id, [...new Set(input.skillIds)]);
    }
    if (input.experienceIds !== undefined) {
      await portfolioRepository.replaceExperiences(db, row.id, [...new Set(input.experienceIds)]);
    }
    if (input.educationIds !== undefined) {
      await portfolioRepository.replaceEducations(db, row.id, [...new Set(input.educationIds)]);
    }
    if (input.projects !== undefined) {
      await portfolioRepository.replaceProjects(
        db,
        row.id,
        input.projects.map((item, index) => ({
          projectId: item.projectId,
          customDescription: item.customDescription ?? null,
          sortOrder: item.sortOrder ?? index,
        })),
      );
    }

    return this.getPortfolio(db, userId);
  },

  async publish(db: D1Database, userId: number): Promise<Portfolio> {
    const now = nowIso();
    const row = await portfolioRepository.ensureForUser(db, userId, now);
    if (!row.title.trim()) {
      throw unprocessable("Judul portofolio wajib diisi sebelum publikasi.", { field: "title" });
    }
    if (!SLUG_PATTERN.test(row.slug)) {
      throw unprocessable("Slug portofolio tidak valid.", { field: "slug" });
    }
    await portfolioRepository.pruneNonCompletedProjects(db, row.id);
    await portfolioRepository.setVisibility(db, row.id, "public", row.published_at ?? now, now);
    return this.getPortfolio(db, userId);
  },

  async unpublish(db: D1Database, userId: number): Promise<Portfolio> {
    const now = nowIso();
    const row = await portfolioRepository.ensureForUser(db, userId, now);
    await portfolioRepository.setVisibility(db, row.id, "private", null, now);
    return this.getPortfolio(db, userId);
  },
};
