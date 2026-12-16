import { unprocessable } from "../helpers/errors";
import { skillRepository } from "../repositories/skillRepository";

// Validates that every id belongs to the owner and returns unique ids in input order.
export async function ensureSkillsOwned(
  db: D1Database,
  userId: number,
  skillIds: number[],
): Promise<number[]> {
  const unique = [...new Set(skillIds)];
  if (unique.length === 0) return unique;
  const ownedCount = await skillRepository.countOwned(db, userId, unique);
  if (ownedCount !== unique.length) {
    throw unprocessable("Salah satu keterampilan tidak ditemukan.", { field: "skillIds" });
  }
  return unique;
}

export function ensureDateOrder(
  start: string | null | undefined,
  end: string | null | undefined,
  startField: string,
  endField: string,
): void {
  if (start && end && end < start) {
    throw unprocessable("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.", {
      fields: [startField, endField],
    });
  }
}
