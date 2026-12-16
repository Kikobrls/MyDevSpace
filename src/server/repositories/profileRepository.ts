import type { UserProfile } from "../../shared/types";

export interface ProfileRow {
  id: number;
  user_id: number;
  full_name: string;
  photo_url: string | null;
  location: string | null;
  headline: string | null;
  bio: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  updated_at: string;
}

export interface ProfileWrite {
  fullName: string;
  photoUrl: string | null;
  location: string | null;
  headline: string | null;
  bio: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  websiteUrl: string | null;
}

export function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    fullName: row.full_name,
    photoUrl: row.photo_url,
    location: row.location,
    headline: row.headline,
    bio: row.bio,
    githubUrl: row.github_url,
    linkedinUrl: row.linkedin_url,
    websiteUrl: row.website_url,
    updatedAt: row.updated_at,
  };
}

export function profileRowToWrite(row: ProfileRow): ProfileWrite {
  return {
    fullName: row.full_name,
    photoUrl: row.photo_url,
    location: row.location,
    headline: row.headline,
    bio: row.bio,
    githubUrl: row.github_url,
    linkedinUrl: row.linkedin_url,
    websiteUrl: row.website_url,
  };
}

export const profileRepository = {
  async findByUser(db: D1Database, userId: number): Promise<ProfileRow | null> {
    return db.prepare("SELECT * FROM user_profiles WHERE user_id = ?").bind(userId).first<ProfileRow>();
  },

  async ensureForUser(db: D1Database, userId: number): Promise<ProfileRow> {
    const existing = await this.findByUser(db, userId);
    if (existing) return existing;
    await db
      .prepare("INSERT INTO user_profiles (user_id, full_name) VALUES (?, '')")
      .bind(userId)
      .run();
    const created = await this.findByUser(db, userId);
    if (!created) throw new Error("Failed to create profile row");
    return created;
  },

  async update(db: D1Database, userId: number, data: ProfileWrite, updatedAt: string): Promise<void> {
    await db
      .prepare(
        `UPDATE user_profiles
         SET full_name = ?, photo_url = ?, location = ?, headline = ?, bio = ?,
             github_url = ?, linkedin_url = ?, website_url = ?, updated_at = ?
         WHERE user_id = ?`,
      )
      .bind(
        data.fullName,
        data.photoUrl,
        data.location,
        data.headline,
        data.bio,
        data.githubUrl,
        data.linkedinUrl,
        data.websiteUrl,
        updatedAt,
        userId,
      )
      .run();
  },
};
