import { z } from "zod";
import {
  EVIDENCE_TYPES,
  LEARNING_CATEGORIES,
  LEARNING_STATUSES,
} from "../../shared/types";
import { idListSchema, nullableDate, nullableText, nullableUrl, text } from "./common";

const skillIds = idListSchema.optional();

export const createLearningSchema = z.object({
  title: text(200),
  description: nullableText(5000),
  category: z.enum(LEARNING_CATEGORIES),
  sourceName: nullableText(200),
  sourceUrl: nullableUrl(),
  startDate: nullableDate(),
  targetDate: nullableDate(),
  completedDate: nullableDate(),
  status: z.enum(LEARNING_STATUSES).optional(),
  skillIds,
});

export const updateLearningSchema = createLearningSchema.partial();

export const createNoteSchema = z.object({
  title: text(200),
  content: z.string().max(20_000, "Maksimal 20000 karakter.").optional(),
});

export const updateNoteSchema = z.object({
  title: text(200).optional(),
  content: z.string().max(20_000, "Maksimal 20000 karakter.").optional(),
});

export const createEvidenceSchema = z
  .object({
    type: z.enum(EVIDENCE_TYPES),
    title: nullableText(200),
    url: nullableUrl(),
    fileKey: nullableText(300),
  })
  .refine((value) => (value.type === "File" ? Boolean(value.fileKey) : Boolean(value.url)), {
    message: "Bukti berbasis URL membutuhkan url, bukti File membutuhkan fileKey.",
    path: ["url"],
  });

export const setSkillsSchema = z.object({
  skillIds: idListSchema,
});
