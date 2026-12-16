import type { Context } from "hono";
import { parseId } from "../helpers/errors";
import { created, noContent, ok } from "../helpers/http";
import { projectService } from "../services/projectService";
import type { AppEnv } from "../types/env";
import { parseBody, parseListQuery } from "../validators/common";
import {
  createProjectSchema,
  createResourceSchema,
  createTaskSchema,
  setProjectSkillsSchema,
  updateProjectSchema,
  updateResourceSchema,
  updateTaskSchema,
  upsertDocumentationSchema,
} from "../validators/project";

function projectId(c: Context<AppEnv>): number {
  return parseId(c.req.param("id") ?? "", "ID proyek");
}

export const projectController = {
  async list(c: Context<AppEnv>) {
    return ok(c, await projectService.list(c.env.DB, c.get("user").id, parseListQuery(c)));
  },

  async detail(c: Context<AppEnv>) {
    return ok(c, await projectService.getDetail(c.env.DB, c.get("user").id, projectId(c)));
  },

  async create(c: Context<AppEnv>) {
    const body = await parseBody(c, createProjectSchema);
    return created(c, await projectService.create(c.env.DB, c.get("user").id, body));
  },

  async update(c: Context<AppEnv>) {
    const body = await parseBody(c, updateProjectSchema);
    return ok(c, await projectService.update(c.env.DB, c.get("user").id, projectId(c), body));
  },

  async remove(c: Context<AppEnv>) {
    await projectService.remove(c.env.DB, c.get("user").id, projectId(c));
    return noContent(c);
  },

  async getSkills(c: Context<AppEnv>) {
    const detail = await projectService.getDetail(c.env.DB, c.get("user").id, projectId(c));
    return ok(c, detail.skills);
  },

  async setSkills(c: Context<AppEnv>) {
    const body = await parseBody(c, setProjectSkillsSchema);
    return ok(
      c,
      await projectService.setSkills(c.env.DB, c.get("user").id, projectId(c), body.skillIds),
    );
  },

  async listTasks(c: Context<AppEnv>) {
    return ok(c, await projectService.listTasks(c.env.DB, c.get("user").id, projectId(c)));
  },

  async createTask(c: Context<AppEnv>) {
    const body = await parseBody(c, createTaskSchema);
    return created(c, await projectService.createTask(c.env.DB, c.get("user").id, projectId(c), body));
  },

  async updateTask(c: Context<AppEnv>) {
    const taskId = parseId(c.req.param("taskId") ?? "", "ID tugas");
    const body = await parseBody(c, updateTaskSchema);
    return ok(
      c,
      await projectService.updateTask(c.env.DB, c.get("user").id, projectId(c), taskId, body),
    );
  },

  async removeTask(c: Context<AppEnv>) {
    const taskId = parseId(c.req.param("taskId") ?? "", "ID tugas");
    await projectService.removeTask(c.env.DB, c.get("user").id, projectId(c), taskId);
    return noContent(c);
  },

  async getDocumentation(c: Context<AppEnv>) {
    const documentation = await projectService.getDocumentation(
      c.env.DB,
      c.get("user").id,
      projectId(c),
    );
    return ok(c, documentation);
  },

  async upsertDocumentation(c: Context<AppEnv>) {
    const body = await parseBody(c, upsertDocumentationSchema);
    return ok(
      c,
      await projectService.upsertDocumentation(c.env.DB, c.get("user").id, projectId(c), body),
    );
  },

  async listResources(c: Context<AppEnv>) {
    return ok(c, await projectService.listResources(c.env.DB, c.get("user").id, projectId(c)));
  },

  async createResource(c: Context<AppEnv>) {
    const body = await parseBody(c, createResourceSchema);
    return created(
      c,
      await projectService.createResource(c.env.DB, c.get("user").id, projectId(c), body),
    );
  },

  async updateResource(c: Context<AppEnv>) {
    const resourceId = parseId(c.req.param("resourceId") ?? "", "ID resource");
    const body = await parseBody(c, updateResourceSchema);
    return ok(
      c,
      await projectService.updateResource(
        c.env.DB,
        c.get("user").id,
        projectId(c),
        resourceId,
        body,
      ),
    );
  },

  async removeResource(c: Context<AppEnv>) {
    const resourceId = parseId(c.req.param("resourceId") ?? "", "ID resource");
    await projectService.removeResource(c.env.DB, c.get("user").id, projectId(c), resourceId);
    return noContent(c);
  },
};
