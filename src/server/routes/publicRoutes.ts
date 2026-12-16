import { Hono } from "hono";
import { publicController } from "../controllers/publicController";
import type { AppEnv } from "../types/env";

export const publicRoutes = new Hono<AppEnv>();

publicRoutes.get("/portfolio/:slug", publicController.portfolio);
publicRoutes.get("/portfolio/:slug/projects/:id", publicController.project);
