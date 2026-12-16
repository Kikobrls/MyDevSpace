import type {
  LearningActivity,
  LearningDetail,
  LearningEvidence,
  LearningNote,
  Paginated,
} from "../../shared/types";
import { nowIso, todayDate } from "../helpers/date";
import { notFound } from "../helpers/errors";
import { paginate } from "../helpers/pagination";
import {
  activityRowToWrite,
  learningRepository,
  mapActivityRow,
  mapEvidenceRow,
  mapNoteRow,
  type ActivityWrite,
  type EvidenceWrite,
  type NoteWrite,
} from "../repositories/learningRepository";
import { skillRepository } from "../repositories/skillRepository";
import { ensureSkillsOwned } from "./shared";

export interface CreateLearningInput {
  title: string;
  description?: string | null;
  category: string;
  sourceName?: string | null;
  sourceUrl?: string | null;
  startDate?: string | null;
  targetDate?: string | null;
  completedDate?: string | null;
  status?: string;
  skillIds?: number[];
}

export type UpdateLearningInput = Partial<CreateLearningInput>;

export interface ListLearningInput {
  page: number;
  pageSize: number;
  search: string;
  status: string;
  category: string;
}

export interface NoteInput {
  title: string;
  content: string;
}

export interface EvidenceInput {
  type: string;
  title?: string | null;
  url?: string | null;
  fileKey?: string | null;
}

export const learningService = {
  async list(
    db: D1Database,
    userId: number,
    query: ListLearningInput,
  ): Promise<Paginated<LearningActivity>> {
    const { rows, total } = await learningRepository.listByUser(db, userId, query);
    const ids = rows.map((row) => row.id);
    const skillsMap = await skillRepository.findSkillsForActivities(db, ids);
    const items = rows.map((row) => mapActivityRow(row, skillsMap.get(row.id) ?? []));
    return paginate(items, total, query.page, query.pageSize);
  },

  async getDetail(db: D1Database, userId: number, id: number): Promise<LearningDetail> {
    const row = await learningRepository.findById(db, userId, id);
    if (!row) throw notFound("Aktivitas belajar tidak ditemukan.");

    const [notes, evidences, skillsMap] = await Promise.all([
      learningRepository.listNotes(db, id),
      learningRepository.listEvidences(db, id),
      skillRepository.findSkillsForActivities(db, [id]),
    ]);

    return {
      ...mapActivityRow(row, skillsMap.get(id) ?? []),
      notes,
      evidences,
    };
  },

  async create(db: D1Database, userId: number, input: CreateLearningInput): Promise<LearningDetail> {
    const status = input.status ?? "Planned";
    let completedDate = input.completedDate ?? null;
    if (status === "Completed" && !completedDate) completedDate = todayDate();

    const data: ActivityWrite = {
      title: input.title,
      description: input.description ?? null,
      category: input.category,
      sourceName: input.sourceName ?? null,
      sourceUrl: input.sourceUrl ?? null,
      startDate: input.startDate ?? null,
      targetDate: input.targetDate ?? null,
      completedDate,
      status,
    };

    const id = await learningRepository.create(db, userId, data, nowIso());
    if (input.skillIds !== undefined) {
      const skillIds = await ensureSkillsOwned(db, userId, input.skillIds);
      await learningRepository.replaceSkills(db, id, skillIds);
    }
    return this.getDetail(db, userId, id);
  },

  async update(
    db: D1Database,
    userId: number,
    id: number,
    input: UpdateLearningInput,
  ): Promise<LearningDetail> {
    const row = await learningRepository.findById(db, userId, id);
    if (!row) throw notFound("Aktivitas belajar tidak ditemukan.");
    const current = activityRowToWrite(row);

    const merged: ActivityWrite = {
      title: input.title ?? current.title,
      description: input.description !== undefined ? input.description : current.description,
      category: input.category ?? current.category,
      sourceName: input.sourceName !== undefined ? input.sourceName : current.sourceName,
      sourceUrl: input.sourceUrl !== undefined ? input.sourceUrl : current.sourceUrl,
      startDate: input.startDate !== undefined ? input.startDate : current.startDate,
      targetDate: input.targetDate !== undefined ? input.targetDate : current.targetDate,
      completedDate:
        input.completedDate !== undefined ? input.completedDate : current.completedDate,
      status: input.status ?? current.status,
    };
    if (merged.status === "Completed" && !merged.completedDate) {
      merged.completedDate = todayDate();
    }

    await learningRepository.update(db, userId, id, merged, nowIso());
    if (input.skillIds !== undefined) {
      const skillIds = await ensureSkillsOwned(db, userId, input.skillIds);
      await learningRepository.replaceSkills(db, id, skillIds);
    }
    return this.getDetail(db, userId, id);
  },

  async remove(db: D1Database, userId: number, id: number): Promise<void> {
    const row = await learningRepository.findById(db, userId, id);
    if (!row) throw notFound("Aktivitas belajar tidak ditemukan.");
    const removed = await learningRepository.remove(db, userId, id);
    if (!removed) throw notFound("Aktivitas belajar tidak ditemukan.");
  },

  async setSkills(
    db: D1Database,
    userId: number,
    id: number,
    skillIds: number[],
  ): Promise<LearningDetail> {
    const row = await learningRepository.findById(db, userId, id);
    if (!row) throw notFound("Aktivitas belajar tidak ditemukan.");
    const owned = await ensureSkillsOwned(db, userId, skillIds);
    await learningRepository.replaceSkills(db, id, owned);
    return this.getDetail(db, userId, id);
  },

  async listNotes(db: D1Database, userId: number, activityId: number): Promise<LearningNote[]> {
    const row = await learningRepository.findById(db, userId, activityId);
    if (!row) throw notFound("Aktivitas belajar tidak ditemukan.");
    return learningRepository.listNotes(db, activityId);
  },

  async addNote(
    db: D1Database,
    userId: number,
    activityId: number,
    input: NoteInput,
  ): Promise<LearningNote> {
    const row = await learningRepository.findById(db, userId, activityId);
    if (!row) throw notFound("Aktivitas belajar tidak ditemukan.");
    const noteId = await learningRepository.createNote(
      db,
      activityId,
      userId,
      { title: input.title, content: input.content },
      nowIso(),
    );
    const note = await learningRepository.findNote(db, activityId, noteId);
    if (!note) throw notFound("Catatan tidak ditemukan.");
    return mapNoteRow(note);
  },

  async updateNote(
    db: D1Database,
    userId: number,
    activityId: number,
    noteId: number,
    input: Partial<NoteInput>,
  ): Promise<LearningNote> {
    const row = await learningRepository.findById(db, userId, activityId);
    if (!row) throw notFound("Aktivitas belajar tidak ditemukan.");
    const note = await learningRepository.findNote(db, activityId, noteId);
    if (!note) throw notFound("Catatan tidak ditemukan.");
    const merged: NoteWrite = {
      title: input.title ?? note.title,
      content: input.content !== undefined ? input.content : note.content,
    };
    await learningRepository.updateNote(db, noteId, merged, nowIso());
    const updated = await learningRepository.findNote(db, activityId, noteId);
    if (!updated) throw notFound("Catatan tidak ditemukan.");
    return mapNoteRow(updated);
  },

  async removeNote(db: D1Database, userId: number, activityId: number, noteId: number): Promise<void> {
    const row = await learningRepository.findById(db, userId, activityId);
    if (!row) throw notFound("Aktivitas belajar tidak ditemukan.");
    const removed = await learningRepository.removeNote(db, activityId, noteId);
    if (!removed) throw notFound("Catatan tidak ditemukan.");
  },

  async addEvidence(
    db: D1Database,
    userId: number,
    activityId: number,
    input: EvidenceInput,
  ): Promise<LearningEvidence> {
    const row = await learningRepository.findById(db, userId, activityId);
    if (!row) throw notFound("Aktivitas belajar tidak ditemukan.");
    const data: EvidenceWrite = {
      type: input.type,
      title: input.title ?? null,
      url: input.url ?? null,
      fileKey: input.fileKey ?? null,
    };
    const evidenceId = await learningRepository.createEvidence(
      db,
      activityId,
      userId,
      data,
      nowIso(),
    );
    const evidence = await learningRepository.findEvidence(db, activityId, evidenceId);
    if (!evidence) throw notFound("Bukti tidak ditemukan.");
    return mapEvidenceRow(evidence);
  },

  async removeEvidence(
    db: D1Database,
    userId: number,
    activityId: number,
    evidenceId: number,
  ): Promise<void> {
    const row = await learningRepository.findById(db, userId, activityId);
    if (!row) throw notFound("Aktivitas belajar tidak ditemukan.");
    const removed = await learningRepository.removeEvidence(db, activityId, evidenceId);
    if (!removed) throw notFound("Bukti tidak ditemukan.");
  },
};
