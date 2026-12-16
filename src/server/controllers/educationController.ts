import type { Context } from "hono";
import { parseId } from "../helpers/errors";
import { created, noContent, ok } from "../helpers/http";
import { educationService } from "../services/educationService";
import type { AppEnv } from "../types/env";
import { parseBody } from "../validators/common";
import { createEducationSchema, updateEducationSchema } from "../validators/profile";

export const educationController = {
  async list(c: Context<AppEnv>) {
    return ok(c, await educationService.list(c.env.DB, c.get("user").id));
  },

  async create(c: Context<AppEnv>) {
    const body = await parseBody(c, createEducationSchema);
    return created(c, await educationService.create(c.env.DB, c.get("user").id, body));
  },

  async update(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID pendidikan");
    const body = await parseBody(c, updateEducationSchema);
    return ok(c, await educationService.update(c.env.DB, c.get("user").id, id, body));
  },

  async remove(c: Context<AppEnv>) {
    const id = parseId(c.req.param("id") ?? "", "ID pendidikan");
    await educationService.remove(c.env.DB, c.get("user").id, id);
    return noContent(c);
  },
};
