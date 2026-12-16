import { Hono } from "hono";
import { fileController } from "../controllers/fileController";
import { requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types/env";

export const fileRoutes = new Hono<AppEnv>();

fileRoutes.use("*", requireAuth);
fileRoutes.post("/", fileController.upload);
fileRoutes.get("/:key", fileController.download);
