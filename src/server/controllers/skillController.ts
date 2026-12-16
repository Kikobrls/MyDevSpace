import type { Context } from "hono";
import { parseId } from "../helpers/errors";
import { created, noContent, ok } from "../helpers/http";
import { skillService } from "../services/skillService";
import type { AppEnv } from "../types/env";
import { parseBody } from "../validators/common";
import { createSkillSchema, updateSkillSchema } from "../validators/profile";

export const skillController = {
  async list(c: Context<AppEnv>) {
    return ok(c, await skillService.list(c.env.DB, c.get("user").id));
  },

  async create(c: Context<AppEnv>) {
    const body = await parseBody(c, createSkillSchema);
    return created(c, await skillService.create(c.env.DB, c.get("user").id, body));
  },

  async update(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID keterampilan");
    const body = await parseBody(c, updateSkillSchema);
    return ok(c, await skillService.update(c.env.DB, c.get("user").id, id, body));
  },

  async remove(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID keterampilan");
    await skillService.remove(c.env.DB, c.get("user").id, id);
    return noContent(c);
  },
};
