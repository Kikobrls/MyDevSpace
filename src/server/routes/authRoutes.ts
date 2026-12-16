import { Hono } from "hono";
import { authController } from "../controllers/authController";
import { requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types/env";

export const authRoutes = new Hono<AppEnv>();

authRoutes.post("/login", authController.login);
authRoutes.post("/logout", requireAuth, authController.logout);
authRoutes.get("/me", requireAuth, authController.me);
