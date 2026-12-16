import { Hono } from "hono";
import { fail } from "./helpers/http";
import { errorHandler } from "./middleware/error";
import { apiRoutes } from "./routes";
import type { AppEnv } from "./types/env";

const app = new Hono<AppEnv>();

app.onError(errorHandler);
app.route("/api", apiRoutes);

app.notFound(async (c) => {
  if (c.req.path === "/api" || c.req.path.startsWith("/api/")) {
    return fail(c, 404, "NOT_FOUND", "Endpoint API tidak ditemukan.");
  }
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text("Not Found", 404);
});

export default app;
