import { Hono } from "hono";
import { sameOriginGuard } from "../middleware/csrf";
import type { AppEnv } from "../types/env";
import { authRoutes } from "./authRoutes";
import { dashboardRoutes } from "./dashboardRoutes";
import { educationRoutes } from "./educationRoutes";
import { experienceRoutes } from "./experienceRoutes";
import { fileRoutes } from "./fileRoutes";
import { learningRoutes } from "./learningRoutes";
import { portfolioRoutes } from "./portfolioRoutes";
import { profileRoutes } from "./profileRoutes";
import { projectRoutes } from "./projectRoutes";
import { publicRoutes } from "./publicRoutes";
import { skillRoutes } from "./skillRoutes";

export const apiRoutes = new Hono<AppEnv>();

apiRoutes.use("*", sameOriginGuard);

apiRoutes.get("/health", (c) => c.json({ data: { status: "ok" } }));

apiRoutes.route("/auth", authRoutes);
apiRoutes.route("/public", publicRoutes);
apiRoutes.route("/dashboard", dashboardRoutes);
apiRoutes.route("/profile", profileRoutes);
apiRoutes.route("/educations", educationRoutes);
apiRoutes.route("/skills", skillRoutes);
apiRoutes.route("/experiences", experienceRoutes);
apiRoutes.route("/learning", learningRoutes);
apiRoutes.route("/projects", projectRoutes);
apiRoutes.route("/portfolio", portfolioRoutes);
apiRoutes.route("/files", fileRoutes);
