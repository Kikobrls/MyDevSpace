import { Hono } from "hono";
import { learningController } from "../controllers/learningController";
import { requireAuth } from "../middleware/auth";
import type { AppEnv } from "../types/env";

export const learningRoutes = new Hono<AppEnv>();

learningRoutes.use("*", requireAuth);

learningRoutes.get("/", learningController.list);
learningRoutes.post("/", learningController.create);
learningRoutes.get("/:id", learningController.detail);
learningRoutes.put("/:id", learningController.update);
learningRoutes.delete("/:id", learningController.remove);

learningRoutes.get("/:id/notes", learningController.listNotes);
learningRoutes.post("/:id/notes", learningController.addNote);
learningRoutes.put("/:id/notes/:noteId", learningController.updateNote);
learningRoutes.delete("/:id/notes/:noteId", learningController.removeNote);

learningRoutes.get("/:id/evidences", learningController.listEvidences);
learningRoutes.post("/:id/evidences", learningController.addEvidence);
learningRoutes.delete("/:id/evidences/:evidenceId", learningController.removeEvidence);

learningRoutes.get("/:id/skills", learningController.getSkills);
learningRoutes.put("/:id/skills", learningController.setSkills);
