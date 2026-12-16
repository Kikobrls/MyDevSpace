import { z } from "zod";
import {
  EDUCATION_LEVELS,
  EDUCATION_STATUSES,
  EXPERIENCE_TYPES,
  SKILL_LEVELS,
} from "../../shared/types";
import {
  nullableDate,
  nullableText,
  nullableUrl,
  optionalYear,
  text,
} from "./common";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254)
    .pipe(z.email("Format email tidak valid.")),
  password: z.string().min(1, "Password wajib diisi.").max(200),
});

export const updateProfileSchema = z.object({
  fullName: text(150),
  photoUrl: nullableUrl(),
  location: nullableText(150),
  headline: nullableText(200),
  bio: nullableText(5000),
  githubUrl: nullableUrl(),
  linkedinUrl: nullableUrl(),
  websiteUrl: nullableUrl(),
});

export const createEducationSchema = z.object({
  institution: text(200),
  level: z.enum(EDUCATION_LEVELS),
  major: nullableText(200),
  startYear: optionalYear,
  endYear: optionalYear,
  status: z.enum(EDUCATION_STATUSES).optional(),
  description: nullableText(3000),
});

export const updateEducationSchema = createEducationSchema.partial();

export const createSkillSchema = z.object({
  name: text(100),
  category: nullableText(100),
  level: z.enum(SKILL_LEVELS),
  description: nullableText(2000),
  startedAt: nullableDate(),
  notes: nullableText(5000),
});

export const updateSkillSchema = createSkillSchema.partial();

export const createExperienceSchema = z.object({
  organization: text(200),
  position: text(200),
  type: z.enum(EXPERIENCE_TYPES),
  startDate: nullableDate(),
  endDate: nullableDate(),
  description: nullableText(5000),
  achievements: nullableText(5000),
});

export const updateExperienceSchema = createExperienceSchema.partial();
