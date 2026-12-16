import type { UserProfile } from "../../shared/types";
import { nowIso } from "../helpers/date";
import { mapProfileRow, profileRepository, profileRowToWrite, type ProfileWrite } from "../repositories/profileRepository";

export interface UpdateProfileInput {
  fullName?: string;
  photoUrl?: string | null;
  location?: string | null;
  headline?: string | null;
  bio?: string | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  websiteUrl?: string | null;
}

export const profileService = {
  async getProfile(db: D1Database, userId: number): Promise<UserProfile> {
    const row = await profileRepository.ensureForUser(db, userId);
    return mapProfileRow(row);
  },

  async updateProfile(
    db: D1Database,
    userId: number,
    input: UpdateProfileInput,
  ): Promise<UserProfile> {
    const row = await profileRepository.ensureForUser(db, userId);
    const current = profileRowToWrite(row);
    const merged: ProfileWrite = {
      fullName: input.fullName ?? current.fullName,
      photoUrl: input.photoUrl !== undefined ? input.photoUrl : current.photoUrl,
      location: input.location !== undefined ? input.location : current.location,
      headline: input.headline !== undefined ? input.headline : current.headline,
      bio: input.bio !== undefined ? input.bio : current.bio,
      githubUrl: input.githubUrl !== undefined ? input.githubUrl : current.githubUrl,
      linkedinUrl: input.linkedinUrl !== undefined ? input.linkedinUrl : current.linkedinUrl,
      websiteUrl: input.websiteUrl !== undefined ? input.websiteUrl : current.websiteUrl,
    };
    await profileRepository.update(db, userId, merged, nowIso());
    return this.getProfile(db, userId);
  },
};
