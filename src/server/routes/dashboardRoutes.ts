import { Hono } from "hono";
import { dashboardController } from "../controllers/dashboardController";
import { requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types/env";

export const dashboardRoutes = new Hono<AppEnv>();

dashboardRoutes.use("*", requireAuth);
dashboardRoutes.get("/", dashboardController.getSummary);
