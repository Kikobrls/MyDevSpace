import { Hono } from "hono";
import { projectController } from "../controllers/projectController";
import { requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types/env";

export const projectRoutes = new Hono<AppEnv>();

projectRoutes.use("*", requireAuth);

projectRoutes.get("/", projectController.list);
projectRoutes.post("/", projectController.create);
projectRoutes.get("/:id", projectController.detail);
projectRoutes.put("/:id", projectController.update);
projectRoutes.delete("/:id", projectController.remove);

projectRoutes.get("/:id/skills", projectController.getSkills);
projectRoutes.put("/:id/skills", projectController.setSkills);

projectRoutes.get("/:id/tasks", projectController.listTasks);
projectRoutes.post("/:id/tasks", projectController.createTask);
projectRoutes.put("/:id/tasks/:taskId", projectController.updateTask);
projectRoutes.delete("/:id/tasks/:taskId", projectController.removeTask);

projectRoutes.get("/:id/documentation", projectController.getDocumentation);
projectRoutes.put("/:id/documentation", projectController.upsertDocumentation);

projectRoutes.get("/:id/resources", projectController.listResources);
projectRoutes.post("/:id/resources", projectController.createResource);
projectRoutes.put("/:id/resources/:resourceId", projectController.updateResource);
projectRoutes.delete("/:id/resources/:resourceId", projectController.removeResource);
