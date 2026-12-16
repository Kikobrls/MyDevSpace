import { Hono } from "hono";
import { portfolioController } from "../controllers/portfolioController";
import { requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types/env";

export const portfolioRoutes = new Hono<AppEnv>();

portfolioRoutes.use("*", requireAuth);
portfolioRoutes.get("/", portfolioController.get);
portfolioRoutes.get("/preview", portfolioController.preview);
portfolioRoutes.put("/", portfolioController.update);
portfolioRoutes.put("/selections", portfolioController.updateSelections);
portfolioRoutes.post("/publish", portfolioController.publish);
portfolioRoutes.post("/unpublish", portfolioController.unpublish);
