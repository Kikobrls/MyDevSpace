import type { Experience, ExperienceType } from "../../shared/types";
import { nowIso } from "../helpers/date";
import { notFound } from "../helpers/errors";
import {
  experienceRepository,
  experienceRowToWrite,
  mapExperienceRow,
  type ExperienceRow,
  type ExperienceWrite,
} from "../repositories/experienceRepository";
import { ensureDateOrder } from "./shared";

export interface CreateExperienceInput {
  organization: string;
  position: string;
  type: ExperienceType;
  startDate?: string | null;
  endDate?: string | null;
  description?: string | null;
  achievements?: string | null;
}

export type UpdateExperienceInput = Partial<CreateExperienceInput>;

export const experienceService = {
  async list(db: D1Database, userId: number): Promise<Experience[]> {
    return experienceRepository.listByUser(db, userId);
  },

  async getOwnedRow(db: D1Database, userId: number, id: number): Promise<ExperienceRow> {
    const row = await experienceRepository.findById(db, userId, id);
    if (!row) throw notFound("Pengalaman tidak ditemukan.");
    return row;
  },

  async create(db: D1Database, userId: number, input: CreateExperienceInput): Promise<Experience> {
    const data: ExperienceWrite = {
      organization: input.organization,
      position: input.position,
      type: input.type,
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
      description: input.description ?? null,
      achievements: input.achievements ?? null,
    };
    ensureDateOrder(data.startDate, data.endDate, "startDate", "endDate");
    const id = await experienceRepository.create(db, userId, data, nowIso());
    const row = await this.getOwnedRow(db, userId, id);
    return mapExperienceRow(row);
  },

  async update(
    db: D1Database,
    userId: number,
    id: number,
    input: UpdateExperienceInput,
  ): Promise<Experience> {
    const row = await this.getOwnedRow(db, userId, id);
    const current = experienceRowToWrite(row);
    const merged: ExperienceWrite = {
      organization: input.organization ?? current.organization,
      position: input.position ?? current.position,
      type: input.type ?? current.type,
      startDate: input.startDate !== undefined ? input.startDate : current.startDate,
      endDate: input.endDate !== undefined ? input.endDate : current.endDate,
      description: input.description !== undefined ? input.description : current.description,
      achievements: input.achievements !== undefined ? input.achievements : current.achievements,
    };
    ensureDateOrder(merged.startDate, merged.endDate, "startDate", "endDate");
    await experienceRepository.update(db, userId, id, merged, nowIso());
    const updated = await this.getOwnedRow(db, userId, id);
    return mapExperienceRow(updated);
  },

  async remove(db: D1Database, userId: number, id: number): Promise<void> {
    await this.getOwnedRow(db, userId, id);
    const removed = await experienceRepository.remove(db, userId, id);
    if (!removed) throw notFound("Pengalaman tidak ditemukan.");
  },
};
