import { Hono } from "hono";
import { educationController } from "../controllers/educationController";
import { requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types/env";

export const educationRoutes = new Hono<AppEnv>();

educationRoutes.use("*", requireAuth);
educationRoutes.get("/", educationController.list);
educationRoutes.post("/", educationController.create);
educationRoutes.put("/:id", educationController.update);
educationRoutes.delete("/:id", educationController.remove);
