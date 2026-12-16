import { z } from "zod";
import type { Context } from "hono";
import { AppError } from "../helpers/errors";
import type { AppEnv } from "../types/env";

export function text(max: number) {
  return z.string().trim().min(1, "Wajib diisi.").max(max, `Maksimal ${max} karakter.`);
}

export function nullableText(max: number) {
  return z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter.`)
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional();
}

const httpUrl = z
  .string()
  .trim()
  .max(500, "URL terlalu panjang.")
  .refine(
    (value) => {
      if (value === "") return true;
      if (value.startsWith("/") && !value.startsWith("//")) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL harus diawali http:// atau https://." },
  );

export function nullableUrl() {
  return httpUrl
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional();
}

export const dateString = z
  .string()
  .trim()
  .max(40)
  .regex(
    /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/,
    "Format tanggal harus YYYY-MM-DD.",
  );

export function nullableDate() {
  return z
    .string()
    .trim()
    .max(40)
    .refine(
      (value) =>
        value === "" ||
        /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(
          value,
        ),
      { message: "Format tanggal harus YYYY-MM-DD." },
    )
    .transform((value) => (value === "" ? null : value))
    .nullable()
    .optional();
}

export const optionalYear = z
  .union([z.number().int().min(1900).max(2200), z.null()])
  .optional();

export const idListSchema = z.array(z.number().int().positive()).max(200);

export type ValidationIssue = { path: string; message: string };

export function formatIssues(error: z.ZodError): ValidationIssue[] {
  return error.issues.map((issue) => ({
    path: issue.path.join("."),
    message: issue.message,
  }));
}

export async function parseBody<S extends z.ZodType>(
  c: Context<AppEnv>,
  schema: S,
): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    throw new AppError(400, "INVALID_JSON", "Body permintaan harus berupa JSON yang valid.");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new AppError(
      422,
      "VALIDATION_ERROR",
      "Data yang dikirim tidak valid.",
      formatIssues(result.error),
    );
  }
  return result.data;
}

function clampInt(raw: string | undefined, fallback: number, min: number, max: number): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(max, Math.max(min, parsed));
}

export interface ListQuery {
  page: number;
  pageSize: number;
  search: string;
  status: string;
  category: string;
  type: string;
}

export function parseListQuery(c: Context<AppEnv>): ListQuery {
  const q = c.req.query();
  return {
    page: clampInt(q.page, 1, 1, 100_000),
    pageSize: clampInt(q.pageSize, 10, 1, 100),
    search: (q.search ?? "").trim().slice(0, 100),
    status: (q.status ?? "").trim().slice(0, 50),
    category: (q.category ?? "").trim().slice(0, 100),
    type: (q.type ?? "").trim().slice(0, 50),
  };
}
