import { Hono } from "hono";
import { experienceController } from "../controllers/experienceController";
import { requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types/env";

export const experienceRoutes = new Hono<AppEnv>();

experienceRoutes.use("*", requireAuth);
experienceRoutes.get("/", experienceController.list);
experienceRoutes.post("/", experienceController.create);
experienceRoutes.put("/:id", experienceController.update);
experienceRoutes.delete("/:id", experienceController.remove);
