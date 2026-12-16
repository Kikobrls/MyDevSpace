import { z } from "zod";
import { PORTFOLIO_SECTIONS, SLUG_PATTERN } from "../../shared/types";
import { nullableText, text } from "./common";

const sectionKeys = PORTFOLIO_SECTIONS;

export const updatePortfolioSchema = z.object({
  title: text(150),
  headline: nullableText(200),
  about: nullableText(5000),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Slug minimal 3 karakter.")
    .max(60, "Slug maksimal 60 karakter.")
    .regex(SLUG_PATTERN, "Slug hanya boleh huruf kecil, angka, dan tanda hubung."),
});

export const sectionFlagsSchema = z.object({
  profile: z.boolean().optional(),
  education: z.boolean().optional(),
  skills: z.boolean().optional(),
  experience: z.boolean().optional(),
  projects: z.boolean().optional(),
});

export const sectionOrderSchema = z
  .array(z.enum(sectionKeys))
  .length(sectionKeys.length, "Urutan harus memuat semua bagian portofolio.")
  .refine((order) => new Set(order).size === sectionKeys.length, {
    message: "Urutan tidak boleh berisi bagian ganda.",
  });

export const updateSelectionsSchema = z.object({
  sections: sectionFlagsSchema.optional(),
  sectionOrder: sectionOrderSchema.optional(),
  skillIds: z.array(z.number().int().positive()).max(200).optional(),
  experienceIds: z.array(z.number().int().positive()).max(200).optional(),
  educationIds: z.array(z.number().int().positive()).max(200).optional(),
  projects: z
    .array(
      z.object({
        projectId: z.number().int().positive(),
        customDescription: nullableText(2000),
        sortOrder: z.number().int().min(0).max(1000).optional(),
      }),
    )
    .max(200)
    .optional(),
});
