import type { Context } from "hono";
import { parseId } from "../helpers/errors";
import { created, noContent, ok } from "../helpers/http";
import { experienceService } from "../services/experienceService";
import type { AppEnv } from "../types/env";
import { parseBody } from "../validators/common";
import { createExperienceSchema, updateExperienceSchema } from "../validators/profile";

export const experienceController = {
  async list(c: Context<AppEnv>) {
    return ok(c, await experienceService.list(c.env.DB, c.get("user").id));
  },

  async create(c: Context<AppEnv>) {
    const body = await parseBody(c, createExperienceSchema);
    return created(c, await experienceService.create(c.env.DB, c.get("user").id, body));
  },

  async update(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID pengalaman");
    const body = await parseBody(c, updateExperienceSchema);
    return ok(c, await experienceService.update(c.env.DB, c.get("user").id, id, body));
  },

  async remove(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID pengalaman");
    await experienceService.remove(c.env.DB, c.get("user").id, id);
    return noContent(c);
  },
};
