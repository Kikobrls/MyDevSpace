import type { Education, EducationLevel, EducationStatus } from "../../shared/types";
import { nowIso } from "../helpers/date";
import { notFound, unprocessable } from "../helpers/errors";
import {
  educationRepository,
  educationRowToWrite,
  mapEducationRow,
  type EducationRow,
  type EducationWrite,
} from "../repositories/educationRepository";

export interface CreateEducationInput {
  institution: string;
  level: EducationLevel;
  major?: string | null;
  startYear?: number | null;
  endYear?: number | null;
  status?: EducationStatus;
  description?: string | null;
}

export type UpdateEducationInput = Partial<CreateEducationInput>;

function validateYears(startYear: number | null, endYear: number | null): void {
  if (startYear !== null && endYear !== null && endYear < startYear) {
    throw unprocessable("Tahun selesai tidak boleh lebih awal dari tahun mulai.", {
      fields: ["startYear", "endYear"],
    });
  }
}

export const educationService = {
  async list(db: D1Database, userId: number): Promise<Education[]> {
    return educationRepository.listByUser(db, userId);
  },

  async getOwnedRow(db: D1Database, userId: number, id: number): Promise<EducationRow> {
    const row = await educationRepository.findById(db, userId, id);
    if (!row) throw notFound("Pendidikan tidak ditemukan.");
    return row;
  },

  async create(db: D1Database, userId: number, input: CreateEducationInput): Promise<Education> {
    const data: EducationWrite = {
      institution: input.institution,
      level: input.level,
      major: input.major ?? null,
      startYear: input.startYear ?? null,
      endYear: input.endYear ?? null,
      status: input.status ?? "On Going",
      description: input.description ?? null,
    };
    validateYears(data.startYear, data.endYear);
    const id = await educationRepository.create(db, userId, data, nowIso());
    const row = await this.getOwnedRow(db, userId, id);
    return mapEducationRow(row);
  },

  async update(
    db: D1Database,
    userId: number,
    id: number,
    input: UpdateEducationInput,
  ): Promise<Education> {
    const row = await this.getOwnedRow(db, userId, id);
    const current = educationRowToWrite(row);
    const merged: EducationWrite = {
      institution: input.institution ?? current.institution,
      level: input.level ?? current.level,
      major: input.major !== undefined ? input.major : current.major,
      startYear: input.startYear !== undefined ? input.startYear : current.startYear,
      endYear: input.endYear !== undefined ? input.endYear : current.endYear,
      status: input.status ?? current.status,
      description: input.description !== undefined ? input.description : current.description,
    };
    validateYears(merged.startYear, merged.endYear);
    await educationRepository.update(db, userId, id, merged, nowIso());
    const updated = await this.getOwnedRow(db, userId, id);
    return mapEducationRow(updated);
  },

  async remove(db: D1Database, userId: number, id: number): Promise<void> {
    await this.getOwnedRow(db, userId, id);
    const removed = await educationRepository.remove(db, userId, id);
    if (!removed) throw notFound("Pendidikan tidak ditemukan.");
  },
};
