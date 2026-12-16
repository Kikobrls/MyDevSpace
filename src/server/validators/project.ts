import { z } from "zod";
import {
  DIFFICULTY_LEVELS,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  RESOURCE_TYPES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from "../../shared/types";
import { idListSchema, nullableDate, nullableText, nullableUrl, text } from "./common";

export const createProjectSchema = z.object({
  name: text(200),
  description: nullableText(5000),
  objective: nullableText(3000),
  category: nullableText(100),
  projectType: z.enum(PROJECT_TYPES),
  difficulty: z.enum(DIFFICULTY_LEVELS).nullable().optional(),
  status: z.enum(PROJECT_STATUSES).optional(),
  startDate: nullableDate(),
  targetDate: nullableDate(),
  completedDate: nullableDate(),
  repositoryUrl: nullableUrl(),
  demoUrl: nullableUrl(),
  skillIds: idListSchema.optional(),
});

export const updateProjectSchema = createProjectSchema.partial();

export const createTaskSchema = z.object({
  title: text(200),
  description: nullableText(3000),
  priority: z.enum(TASK_PRIORITIES).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  deadline: nullableDate(),
});

export const updateTaskSchema = createTaskSchema.partial();

export const upsertDocumentationSchema = z.object({
  problemStatement: nullableText(10_000),
  solution: nullableText(10_000),
  challenges: nullableText(10_000),
  results: nullableText(10_000),
  lessonsLearned: nullableText(10_000),
});

export const createResourceSchema = z.object({
  type: z.enum(RESOURCE_TYPES),
  title: nullableText(200),
  url: nullableUrl(),
  description: nullableText(2000),
  fileKey: nullableText(300),
});

export const updateResourceSchema = createResourceSchema.partial();

export const setProjectSkillsSchema = z.object({
  skillIds: idListSchema,
});
