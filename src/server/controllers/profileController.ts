import type { Context } from "hono";
import { ok } from "../helpers/http";
import { profileService } from "../services/profileService";
import type { AppEnv } from "../types/env";
import { parseBody } from "../validators/common";
import { updateProfileSchema } from "../validators/profile";

export const profileController = {
  async get(c: Context<AppEnv>) {
    return ok(c, await profileService.getProfile(c.env.DB, c.get("user").id));
  },

  async update(c: Context<AppEnv>) {
    const body = await parseBody(c, updateProfileSchema);
    return ok(c, await profileService.updateProfile(c.env.DB, c.get("user").id, body));
  },
};
