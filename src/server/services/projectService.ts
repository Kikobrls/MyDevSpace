import type {
  DifficultyLevel,
  Paginated,
  ProjectDetail,
  ProjectDocumentation,
  ProjectResource,
  ProjectStatus,
  ProjectTask,
  ProjectType,
  Skill,
  TaskPriority,
  TaskStatus,
} from "../../shared/types";
import { nowIso, todayDate } from "../helpers/date";
import { notFound, unprocessable } from "../helpers/errors";
import { paginate } from "../helpers/pagination";
import { portfolioRepository } from "../repositories/portfolioRepository";
import {
  emptyTaskStats,
  mapDocumentationRow,
  mapProjectRow,
  mapResourceRow,
  mapTaskRow,
  projectRepository,
  projectRowToWrite,
  taskRowToWrite,
  type DocumentationWrite,
  type ProjectRow,
  type ProjectWrite,
  type ResourceWrite,
  type TaskWrite,
} from "../repositories/projectRepository";
import { skillRepository } from "../repositories/skillRepository";
import { ensureSkillsOwned } from "./shared";

export interface CreateProjectInput {
  name: string;
  description?: string | null;
  objective?: string | null;
  category?: string | null;
  projectType: ProjectType;
  difficulty?: DifficultyLevel | null;
  status?: ProjectStatus;
  startDate?: string | null;
  targetDate?: string | null;
  completedDate?: string | null;
  repositoryUrl?: string | null;
  demoUrl?: string | null;
  skillIds?: number[];
}

export type UpdateProjectInput = Partial<CreateProjectInput>;

export interface ListProjectsInput {
  page: number;
  pageSize: number;
  search: string;
  status: string;
  type: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string | null;
  priority?: TaskPriority;
  status?: TaskStatus;
  deadline?: string | null;
}

export type UpdateTaskInput = Partial<CreateTaskInput>;

export interface UpsertDocumentationInput {
  problemStatement?: string | null;
  solution?: string | null;
  challenges?: string | null;
  results?: string | null;
  lessonsLearned?: string | null;
}

export interface CreateResourceInput {
  type: string;
  title?: string | null;
  url?: string | null;
  description?: string | null;
  fileKey?: string | null;
}

export type UpdateResourceInput = Partial<CreateResourceInput>;

export const projectService = {
  async list(
    db: D1Database,
    userId: number,
    query: ListProjectsInput,
  ): Promise<Paginated<ReturnType<typeof mapProjectRow>>> {
    const { rows, total } = await projectRepository.listByUser(db, userId, query);
    const ids = rows.map((row) => row.id);
    const [skillsMap, statsMap] = await Promise.all([
      skillRepository.findSkillsForProjects(db, ids),
      projectRepository.taskStatsForProjects(db, ids),
    ]);
    const items = rows.map((row) =>
      mapProjectRow(row, skillsMap.get(row.id) ?? [], statsMap.get(row.id) ?? emptyTaskStats()),
    );
    return paginate(items, total, query.page, query.pageSize);
  },

  async getOwnedRow(db: D1Database, userId: number, id: number): Promise<ProjectRow> {
    const row = await projectRepository.findById(db, userId, id);
    if (!row) throw notFound("Proyek tidak ditemukan.");
    return row;
  },

  async getDetail(db: D1Database, userId: number, id: number): Promise<ProjectDetail> {
    const row = await this.getOwnedRow(db, userId, id);
    const [skillsMap, statsMap, tasks, documentation, resources] = await Promise.all([
      skillRepository.findSkillsForProjects(db, [id]),
      projectRepository.taskStatsForProjects(db, [id]),
      projectRepository.listTasks(db, id),
      projectRepository.getDocumentation(db, id),
      projectRepository.listResources(db, id),
    ]);
    return {
      ...mapProjectRow(row, skillsMap.get(id) ?? [], statsMap.get(id) ?? emptyTaskStats()),
      tasks,
      documentation: documentation ? mapDocumentationRow(documentation) : null,
      resources,
    };
  },

  async create(db: D1Database, userId: number, input: CreateProjectInput): Promise<ProjectDetail> {
    const status = input.status ?? "Planned";
    let completedDate = input.completedDate ?? null;
    if (status === "Completed" && !completedDate) completedDate = todayDate();

    const data: ProjectWrite = {
      name: input.name,
      description: input.description ?? null,
      objective: input.objective ?? null,
      category: input.category ?? null,
      projectType: input.projectType,
      difficulty: input.difficulty ?? null,
      status,
      startDate: input.startDate ?? null,
      targetDate: input.targetDate ?? null,
      completedDate,
      repositoryUrl: input.repositoryUrl ?? null,
      demoUrl: input.demoUrl ?? null,
    };

    const id = await projectRepository.create(db, userId, data, nowIso());
    if (input.skillIds !== undefined) {
      const skillIds = await ensureSkillsOwned(db, userId, input.skillIds);
      await projectRepository.replaceSkills(db, id, skillIds);
    }
    return this.getDetail(db, userId, id);
  },

  async update(
    db: D1Database,
    userId: number,
    id: number,
    input: UpdateProjectInput,
  ): Promise<ProjectDetail> {
    const row = await this.getOwnedRow(db, userId, id);
    const current = projectRowToWrite(row);
    const merged: ProjectWrite = {
      name: input.name ?? current.name,
      description: input.description !== undefined ? input.description : current.description,
      objective: input.objective !== undefined ? input.objective : current.objective,
      category: input.category !== undefined ? input.category : current.category,
      projectType: input.projectType ?? current.projectType,
      difficulty: input.difficulty !== undefined ? input.difficulty : current.difficulty,
      status: input.status ?? current.status,
      startDate: input.startDate !== undefined ? input.startDate : current.startDate,
      targetDate: input.targetDate !== undefined ? input.targetDate : current.targetDate,
      completedDate:
        input.completedDate !== undefined ? input.completedDate : current.completedDate,
      repositoryUrl:
        input.repositoryUrl !== undefined ? input.repositoryUrl : current.repositoryUrl,
      demoUrl: input.demoUrl !== undefined ? input.demoUrl : current.demoUrl,
    };
    if (merged.status === "Completed" && !merged.completedDate) {
      merged.completedDate = todayDate();
    }

    await projectRepository.update(db, userId, id, merged, nowIso());
    if (merged.status !== "Completed") {
      // Only Completed projects may stay selected in the portfolio.
      await portfolioRepository.removeProjectSelections(db, id);
    }
    if (input.skillIds !== undefined) {
      const skillIds = await ensureSkillsOwned(db, userId, input.skillIds);
      await projectRepository.replaceSkills(db, id, skillIds);
    }
    return this.getDetail(db, userId, id);
  },

  async remove(db: D1Database, userId: number, id: number): Promise<void> {
    await this.getOwnedRow(db, userId, id);
    const removed = await projectRepository.remove(db, userId, id);
    if (!removed) throw notFound("Proyek tidak ditemukan.");
  },

  async setSkills(
    db: D1Database,
    userId: number,
    projectId: number,
    skillIds: number[],
  ): Promise<Skill[]> {
    await this.getOwnedRow(db, userId, projectId);
    const owned = await ensureSkillsOwned(db, userId, skillIds);
    await projectRepository.replaceSkills(db, projectId, owned);
    const skillsMap = await skillRepository.findSkillsForProjects(db, [projectId]);
    return skillsMap.get(projectId) ?? [];
  },

  async listTasks(db: D1Database, userId: number, projectId: number): Promise<ProjectTask[]> {
    await this.getOwnedRow(db, userId, projectId);
    return projectRepository.listTasks(db, projectId);
  },

  async createTask(
    db: D1Database,
    userId: number,
    projectId: number,
    input: CreateTaskInput,
  ): Promise<ProjectTask> {
    await this.getOwnedRow(db, userId, projectId);
    const status = input.status ?? "Todo";
    const data: TaskWrite = {
      title: input.title,
      description: input.description ?? null,
      priority: input.priority ?? "Medium",
      status,
      deadline: input.deadline ?? null,
      completedAt: status === "Done" ? todayDate() : null,
    };
    const taskId = await projectRepository.createTask(db, projectId, userId, data, nowIso());
    const task = await projectRepository.findTask(db, projectId, taskId);
    if (!task) throw notFound("Tugas tidak ditemukan.");
    return mapTaskRow(task);
  },

  async updateTask(
    db: D1Database,
    userId: number,
    projectId: number,
    taskId: number,
    input: UpdateTaskInput,
  ): Promise<ProjectTask> {
    await this.getOwnedRow(db, userId, projectId);
    const task = await projectRepository.findTask(db, projectId, taskId);
    if (!task) throw notFound("Tugas tidak ditemukan.");
    const current = taskRowToWrite(task);
    const merged: TaskWrite = {
      title: input.title ?? current.title,
      description: input.description !== undefined ? input.description : current.description,
      priority: input.priority ?? current.priority,
      status: input.status ?? current.status,
      deadline: input.deadline !== undefined ? input.deadline : current.deadline,
      completedAt: current.completedAt,
    };
    if (merged.status === "Done") {
      if (!merged.completedAt) merged.completedAt = todayDate();
    } else {
      merged.completedAt = null;
    }
    await projectRepository.updateTask(db, taskId, merged, nowIso());
    const updated = await projectRepository.findTask(db, projectId, taskId);
    if (!updated) throw notFound("Tugas tidak ditemukan.");
    return mapTaskRow(updated);
  },

  async removeTask(
    db: D1Database,
    userId: number,
    projectId: number,
    taskId: number,
  ): Promise<void> {
    await this.getOwnedRow(db, userId, projectId);
    const removed = await projectRepository.removeTask(db, projectId, taskId);
    if (!removed) throw notFound("Tugas tidak ditemukan.");
  },

  async getDocumentation(
    db: D1Database,
    userId: number,
    projectId: number,
  ): Promise<ProjectDocumentation | null> {
    await this.getOwnedRow(db, userId, projectId);
    const row = await projectRepository.getDocumentation(db, projectId);
    return row ? mapDocumentationRow(row) : null;
  },

  async upsertDocumentation(
    db: D1Database,
    userId: number,
    projectId: number,
    input: UpsertDocumentationInput,
  ): Promise<ProjectDocumentation | null> {
    await this.getOwnedRow(db, userId, projectId);
    const existing = await projectRepository.getDocumentation(db, projectId);
    const merged: DocumentationWrite = {
      problemStatement:
        input.problemStatement !== undefined
          ? input.problemStatement
          : (existing?.problem_statement ?? null),
      solution:
        input.solution !== undefined ? input.solution : (existing?.solution ?? null),
      challenges:
        input.challenges !== undefined ? input.challenges : (existing?.challenges ?? null),
      results: input.results !== undefined ? input.results : (existing?.results ?? null),
      lessonsLearned:
        input.lessonsLearned !== undefined
          ? input.lessonsLearned
          : (existing?.lessons_learned ?? null),
    };
    await projectRepository.upsertDocumentation(db, projectId, userId, merged, nowIso());
    return this.getDocumentation(db, userId, projectId);
  },

  async listResources(
    db: D1Database,
    userId: number,
    projectId: number,
  ): Promise<ProjectResource[]> {
    await this.getOwnedRow(db, userId, projectId);
    return projectRepository.listResources(db, projectId);
  },

  async createResource(
    db: D1Database,
    userId: number,
    projectId: number,
    input: CreateResourceInput,
  ): Promise<ProjectResource> {
    await this.getOwnedRow(db, userId, projectId);
    const data: ResourceWrite = {
      type: input.type,
      title: input.title ?? null,
      url: input.url ?? null,
      description: input.description ?? null,
      fileKey: input.fileKey ?? null,
    };
    if (!data.url && !data.fileKey) {
      throw unprocessable("Resource harus memiliki URL atau fileKey.", { field: "url" });
    }
    const resourceId = await projectRepository.createResource(db, projectId, userId, data, nowIso());
    const resource = await projectRepository.findResource(db, projectId, resourceId);
    if (!resource) throw notFound("Resource tidak ditemukan.");
    return mapResourceRow(resource);
  },

  async updateResource(
    db: D1Database,
    userId: number,
    projectId: number,
    resourceId: number,
    input: UpdateResourceInput,
  ): Promise<ProjectResource> {
    await this.getOwnedRow(db, userId, projectId);
    const resource = await projectRepository.findResource(db, projectId, resourceId);
    if (!resource) throw notFound("Resource tidak ditemukan.");
    const merged: ResourceWrite = {
      type: input.type ?? resource.type,
      title: input.title !== undefined ? input.title : resource.title,
      url: input.url !== undefined ? input.url : resource.url,
      description:
        input.description !== undefined ? input.description : resource.description,
      fileKey: input.fileKey !== undefined ? input.fileKey : resource.file_key,
    };
    if (!merged.url && !merged.fileKey) {
      throw unprocessable("Resource harus memiliki URL atau fileKey.", { field: "url" });
    }
    await projectRepository.updateResource(db, resourceId, merged);
    const updated = await projectRepository.findResource(db, projectId, resourceId);
    if (!updated) throw notFound("Resource tidak ditemukan.");
    return mapResourceRow(updated);
  },

  async removeResource(
    db: D1Database,
    userId: number,
    projectId: number,
    resourceId: number,
  ): Promise<void> {
    await this.getOwnedRow(db, userId, projectId);
    const removed = await projectRepository.removeResource(db, projectId, resourceId);
    if (!removed) throw notFound("Resource tidak ditemukan.");
  },
};
