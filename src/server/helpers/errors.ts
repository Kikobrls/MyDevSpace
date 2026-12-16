import type { ContentfulStatusCode } from "hono/utils/http-status";

export class AppError extends Error {
  readonly status: ContentfulStatusCode;
  readonly code: string;
  readonly details?: unknown;

  constructor(status: ContentfulStatusCode, code: string, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function badRequest(message: string, details?: unknown): AppError {
  return new AppError(400, "BAD_REQUEST", message, details);
}

export function unauthorized(message = "Silakan login terlebih dahulu."): AppError {
  return new AppError(401, "UNAUTHENTICATED", message);
}

export function forbidden(message = "Anda tidak memiliki akses ke sumber daya ini."): AppError {
  return new AppError(403, "FORBIDDEN", message);
}

export function notFound(message = "Data tidak ditemukan."): AppError {
  return new AppError(404, "NOT_FOUND", message);
}

export function conflict(message: string, details?: unknown): AppError {
  return new AppError(409, "CONFLICT", message, details);
}

export function unprocessable(message: string, details?: unknown): AppError {
  return new AppError(422, "VALIDATION_ERROR", message, details);
}

export function parseId(raw: string, resource = "Data"): number {
  if (!/^\d+$/.test(raw)) {
    throw badRequest(`${resource} tidak valid.`);
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw badRequest(`${resource} tidak valid.`);
  }
  return value;
}
