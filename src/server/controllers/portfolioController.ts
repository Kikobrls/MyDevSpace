import type { Context } from "hono";
import { ok } from "../helpers/http";
import { portfolioService } from "../services/portfolioService";
import { publicService } from "../services/publicService";
import type { AppEnv } from "../types/env";
import { parseBody } from "../validators/common";
import { updatePortfolioSchema, updateSelectionsSchema } from "../validators/portfolio";

export const portfolioController = {
  async get(c: Context<AppEnv>) {
    return ok(c, await portfolioService.getPortfolio(c.env.DB, c.get("user").id));
  },

  async preview(c: Context<AppEnv>) {
    return ok(c, await publicService.getPreview(c.env.DB, c.get("user").id));
  },

  async update(c: Context<AppEnv>) {
    const body = await parseBody(c, updatePortfolioSchema);
    return ok(c, await portfolioService.updatePortfolio(c.env.DB, c.get("user").id, body));
  },

  async updateSelections(c: Context<AppEnv>) {
    const body = await parseBody(c, updateSelectionsSchema);
    return ok(c, await portfolioService.updateSelections(c.env.DB, c.get("user").id, body));
  },

  async publish(c: Context<AppEnv>) {
    return ok(c, await portfolioService.publish(c.env.DB, c.get("user").id));
  },

  async unpublish(c: Context<AppEnv>) {
    return ok(c, await portfolioService.unpublish(c.env.DB, c.get("user").id));
  },
};
