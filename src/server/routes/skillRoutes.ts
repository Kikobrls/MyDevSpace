import { Hono } from "hono";
import { skillController } from "../controllers/skillController";
import { requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types/env";

export const skillRoutes = new Hono<AppEnv>();

skillRoutes.use("*", requireAuth);
skillRoutes.get("/", skillController.list);
skillRoutes.post("/", skillController.create);
skillRoutes.put("/:id", skillController.update);
skillRoutes.delete("/:id", skillController.remove);
