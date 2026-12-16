import type { Context } from "hono";
import { ok } from "../helpers/http";
import { dashboardService } from "../services/dashboardService";
import type { AppEnv } from "../types/env";

export const dashboardController = {
  async getSummary(c: Context<AppEnv>) {
    const summary = await dashboardService.getSummary(c.env.DB, c.get("user").id);
    return ok(c, summary);
  },
};
