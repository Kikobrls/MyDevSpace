import type { ErrorHandler, NotFoundHandler } from "hono";
import { HTTPException } from "hono/http-exception";
import type { ContentfulStatusCode } from "hono/utils/http-status";
import { AppError } from "../helpers/errors";
import { fail } from "../helpers/http";
import type { AppEnv } from "../types/env";

export const errorHandler: ErrorHandler<AppEnv> = (err, c) => {
  if (err instanceof AppError) {
    return fail(c, err.status, err.code, err.message, err.details);
  }
  if (err instanceof HTTPException) {
    const status = err.status as ContentfulStatusCode;
    const code =
      status === 401 ? "UNAUTHENTICATED" : status === 403 ? "FORBIDDEN" : "HTTP_ERROR";
    return fail(c, status, code, err.message || "Permintaan tidak dapat diproses.");
  }
  console.error("Unhandled server error:", err);
  return fail(c, 500, "INTERNAL_ERROR", "Terjadi kesalahan pada server.");
};

export const apiNotFound: NotFoundHandler<AppEnv> = (c) => {
  return fail(c, 404, "NOT_FOUND", "Endpoint API tidak ditemukan.");
};
