import type { Skill, SkillLevel } from "../../shared/types";
import { nowIso } from "../helpers/date";
import { conflict, notFound } from "../helpers/errors";
import {
  mapUserSkillRow,
  skillRepository,
  type UserSkillRow,
  type UserSkillWrite,
} from "../repositories/skillRepository";

export interface CreateSkillInput {
  name: string;
  category?: string | null;
  level: SkillLevel;
  description?: string | null;
  startedAt?: string | null;
  notes?: string | null;
}

export type UpdateSkillInput = Partial<CreateSkillInput>;

function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Error && /unique/i.test(error.message);
}

export const skillService = {
  async list(db: D1Database, userId: number): Promise<Skill[]> {
    return skillRepository.listByUser(db, userId);
  },

  async getOwnedRow(db: D1Database, userId: number, id: number): Promise<UserSkillRow> {
    const row = await skillRepository.findById(db, userId, id);
    if (!row) throw notFound("Keterampilan tidak ditemukan.");
    return row;
  },

  async create(db: D1Database, userId: number, input: CreateSkillInput): Promise<Skill> {
    const existingCatalog = await skillRepository.findCatalogSkillByName(db, input.name);
    if (existingCatalog) {
      const existingForUser = await skillRepository.findUserSkillByCatalogId(
        db,
        userId,
        existingCatalog.id,
      );
      if (existingForUser) {
        throw conflict("Keterampilan dengan nama tersebut sudah ada.");
      }
    }

    const skillId = await skillRepository.findOrCreateCatalogSkill(
      db,
      input.name,
      input.category ?? null,
    );
    const data: UserSkillWrite = {
      level: input.level,
      description: input.description ?? null,
      startedAt: input.startedAt ?? null,
      notes: input.notes ?? null,
    };
    let id: number;
    try {
      id = await skillRepository.createUserSkill(db, userId, skillId, data, nowIso());
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw conflict("Keterampilan dengan nama tersebut sudah ada.");
      }
      throw error;
    }
    const row = await this.getOwnedRow(db, userId, id);
    return mapUserSkillRow(row);
  },

  async update(
    db: D1Database,
    userId: number,
    id: number,
    input: UpdateSkillInput,
  ): Promise<Skill> {
    const row = await this.getOwnedRow(db, userId, id);
    let skillId = row.skill_id;

    if (input.name !== undefined || input.category !== undefined) {
      const nextName = input.name ?? row.name;
      const nextCategory = input.category !== undefined ? input.category : row.category;
      const catalogId = await skillRepository.findOrCreateCatalogSkill(db, nextName, nextCategory);
      if (catalogId !== row.skill_id) {
        const duplicate = await skillRepository.findUserSkillByCatalogId(db, userId, catalogId);
        if (duplicate && duplicate.id !== id) {
          throw conflict("Keterampilan dengan nama tersebut sudah ada.");
        }
      }
      skillId = catalogId;
      if (input.category !== undefined) {
        await skillRepository.updateCatalogSkill(db, catalogId, nextName, nextCategory);
      }
    }

    const data: UserSkillWrite = {
      level: (input.level ?? row.level) as SkillLevel,
      description: input.description !== undefined ? input.description : row.description,
      startedAt: input.startedAt !== undefined ? input.startedAt : row.started_at,
      notes: input.notes !== undefined ? input.notes : row.notes,
    };

    try {
      await skillRepository.updateUserSkill(db, userId, id, skillId, data, nowIso());
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        throw conflict("Keterampilan dengan nama tersebut sudah ada.");
      }
      throw error;
    }
    const updated = await this.getOwnedRow(db, userId, id);
    return mapUserSkillRow(updated);
  },

  async remove(db: D1Database, userId: number, id: number): Promise<void> {
    await this.getOwnedRow(db, userId, id);
    const removed = await skillRepository.removeUserSkill(db, userId, id);
    if (!removed) throw notFound("Keterampilan tidak ditemukan.");
  },
};
