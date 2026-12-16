import type { Context } from "hono";
import { parseId } from "../helpers/errors";
import { created, noContent, ok } from "../helpers/http";
import { learningService } from "../services/learningService";
import type { AppEnv } from "../types/env";
import { parseBody, parseListQuery } from "../validators/common";
import {
  createEvidenceSchema,
  createLearningSchema,
  createNoteSchema,
  setSkillsSchema,
  updateLearningSchema,
  updateNoteSchema,
} from "../validators/learning";

export const learningController = {
  async list(c: Context<AppEnv>) {
    const query = parseListQuery(c);
    return ok(c, await learningService.list(c.env.DB, c.get("user").id, query));
  },

  async detail(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID aktivitas");
    return ok(c, await learningService.getDetail(c.env.DB, c.get("user").id, id));
  },

  async create(c: Context<AppEnv>) {
    const body = await parseBody(c, createLearningSchema);
    return created(c, await learningService.create(c.env.DB, c.get("user").id, body));
  },

  async update(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID aktivitas");
    const body = await parseBody(c, updateLearningSchema);
    return ok(c, await learningService.update(c.env.DB, c.get("user").id, id, body));
  },

  async remove(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID aktivitas");
    await learningService.remove(c.env.DB, c.get("user").id, id);
    return noContent(c);
  },

  async listNotes(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID aktivitas");
    return ok(c, await learningService.listNotes(c.env.DB, c.get("user").id, id));
  },

  async addNote(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID aktivitas");
    const body = await parseBody(c, createNoteSchema);
    const note = await learningService.addNote(c.env.DB, c.get("user").id, id, {
      title: body.title,
      content: body.content ?? "",
    });
    return created(c, note);
  },

  async updateNote(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID aktivitas");
    const noteId = parseId(c.req.param("noteId") ?? "", "ID catatan");
    const body = await parseBody(c, updateNoteSchema);
    return ok(c, await learningService.updateNote(c.env.DB, c.get("user").id, id, noteId, body));
  },

  async removeNote(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID aktivitas");
    const noteId = parseId(c.req.param("noteId") ?? "", "ID catatan");
    await learningService.removeNote(c.env.DB, c.get("user").id, id, noteId);
    return noContent(c);
  },

  async listEvidences(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID aktivitas");
    const detail = await learningService.getDetail(c.env.DB, c.get("user").id, id);
    return ok(c, detail.evidences);
  },

  async addEvidence(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID aktivitas");
    const body = await parseBody(c, createEvidenceSchema);
    return created(c, await learningService.addEvidence(c.env.DB, c.get("user").id, id, body));
  },

  async removeEvidence(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID aktivitas");
    const evidenceId = parseId(c.req.param("evidenceId") ?? "", "ID bukti");
    await learningService.removeEvidence(c.env.DB, c.get("user").id, id, evidenceId);
    return noContent(c);
  },

  async getSkills(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID aktivitas");
    const detail = await learningService.getDetail(c.env.DB, c.get("user").id, id);
    return ok(c, detail.skills);
  },

  async setSkills(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID aktivitas");
    const body = await parseBody(c, setSkillsSchema);
    return ok(c, await learningService.setSkills(c.env.DB, c.get("user").id, id, body.skillIds));
  },
};
