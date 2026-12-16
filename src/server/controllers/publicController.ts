import type { Context } from "hono";
import { parseId } from "../helpers/errors";
import { ok } from "../helpers/http";
import { publicService } from "../services/publicService";
import type { AppEnv } from "../types/env";

export const publicController = {
  async portfolio(c: Context<AppEnv>) {
    const slug = (c.req.param("slug") ?? "").trim().toLowerCase();
    return ok(c, await publicService.getPortfolioBySlug(c.env.DB, slug));
  },

  async project(c: Context<AppEnv>) {
    const slug = (c.req.param("slug") ?? "").trim().toLowerCase();
    const projectId = parseId(c.req.param("id") ?? "", "ID proyek");
    return ok(c, await publicService.getProject(c.env.DB, slug, projectId));
  },
};
