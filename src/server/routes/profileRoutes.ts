import { Hono } from "hono";
import { profileController } from "../controllers/profileController";
import { requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types/env";

export const profileRoutes = new Hono<AppEnv>();

profileRoutes.use("*", requireAuth);
profileRoutes.get("/", profileController.get);
profileRoutes.put("/", profileController.update);
