import { Hono } from "hono";
import { requireSession, type SessionUser } from "./auth";
import { authRoutes } from "./routes/auth";
import { projectsRoutes } from "./routes/projects";
import { entriesRoutes } from "./routes/entries";
import { fixedCostsRoutes } from "./routes/fixed-costs";
import { summaryRoutes } from "./routes/summary";
import { forecastRoutes } from "./routes/forecast";
import { exportRoutes } from "./routes/export";
import { locksRoutes } from "./routes/locks";
import { projectTypesRoutes } from "./routes/project-types";
import { freelanceRoutes } from "./routes/freelance";

export type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
};

export type AppEnv = {
  Bindings: Env;
  Variables: { user: SessionUser };
};

const app = new Hono<AppEnv>();

// Public auth endpoints (signup/login/logout/me).
app.route("/api/auth", authRoutes);

// Everything else under /api requires a valid session cookie.
app.use("/api/*", requireSession);

app.route("/api/projects", projectsRoutes);
app.route("/api/entries", entriesRoutes);
app.route("/api/fixed-costs", fixedCostsRoutes);
app.route("/api/summary", summaryRoutes);
app.route("/api/forecast", forecastRoutes);
app.route("/api/export", exportRoutes);
app.route("/api/locks", locksRoutes);
app.route("/api/project-types", projectTypesRoutes);
app.route("/api/freelance", freelanceRoutes);

// Static SPA fallback.
app.all("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
