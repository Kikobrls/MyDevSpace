import type { Context } from "hono";
import { AppError, notFound, unprocessable } from "../helpers/errors";
import { created } from "../helpers/http";
import type { AppEnv } from "../types/env";

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;

const ALLOWED_TYPES: Record<string, { ext: string; kind: "image" | "document" }> = {
  "image/png": { ext: "png", kind: "image" },
  "image/jpeg": { ext: "jpg", kind: "image" },
  "image/webp": { ext: "webp", kind: "image" },
  "image/gif": { ext: "gif", kind: "image" },
  "application/pdf": { ext: "pdf", kind: "document" },
  "text/plain": { ext: "txt", kind: "document" },
  "text/markdown": { ext: "md", kind: "document" },
};

const KEY_PATTERN = /^[a-f0-9]{16,64}\.[a-z0-9]{2,5}$/;

function requireBucket(c: Context<AppEnv>): R2Bucket {
  if (!c.env.FILES) {
    throw new AppError(
      503,
      "STORAGE_NOT_CONFIGURED",
      "Penyimpanan file belum diaktifkan. Gunakan URL eksternal untuk saat ini.",
    );
  }
  return c.env.FILES;
}

function randomKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export const fileController = {
  async upload(c: Context<AppEnv>) {
    const bucket = requireBucket(c);

    let form: FormData;
    try {
      form = await c.req.formData();
    } catch {
      throw new AppError(400, "INVALID_FORM", "Form upload tidak valid.");
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new AppError(400, "FILE_REQUIRED", 'File wajib disertakan pada field "file".');
    }

    const meta = ALLOWED_TYPES[file.type];
    if (!meta) {
      throw new AppError(415, "UNSUPPORTED_MEDIA_TYPE", "Jenis file tidak didukung.");
    }

    const maxBytes = meta.kind === "image" ? MAX_IMAGE_BYTES : MAX_DOCUMENT_BYTES;
    if (file.size <= 0 || file.size > maxBytes) {
      throw unprocessable(
        `Ukuran file maksimal ${Math.floor(maxBytes / (1024 * 1024))} MB untuk jenis ini.`,
        { field: "file" },
      );
    }

    const key = `${randomKey()}.${meta.ext}`;
    const buffer = await file.arrayBuffer();
    await bucket.put(key, buffer, { httpMetadata: { contentType: file.type } });

    return created(c, {
      key,
      url: `/api/files/${key}`,
      size: file.size,
      contentType: file.type,
    });
  },

  async download(c: Context<AppEnv>) {
    const bucket = requireBucket(c);
    const key = c.req.param("key") ?? "";
    if (!KEY_PATTERN.test(key)) throw notFound("File tidak ditemukan.");

    const object = await bucket.get(key);
    if (!object) throw notFound("File tidak ditemukan.");

    const headers = new Headers();
    headers.set("Content-Type", object.httpMetadata?.contentType ?? "application/octet-stream");
    headers.set("Cache-Control", "private, max-age=3600");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Content-Disposition", `inline; filename="${key}"`);

    return new Response(object.body, { headers });
  },
};
