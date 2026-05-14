import { Hono } from "hono";
import { requireAccess } from "./access";
import { projectsRoutes } from "./routes/projects";
import { entriesRoutes } from "./routes/entries";
import { fixedCostsRoutes } from "./routes/fixed-costs";
import { summaryRoutes } from "./routes/summary";
import { forecastRoutes } from "./routes/forecast";
import { exportRoutes } from "./routes/export";
import { locksRoutes } from "./routes/locks";

export type Env = {
  DB: D1Database;
  ASSETS: Fetcher;
  OWNER_EMAIL: string;
};

const app = new Hono<{ Bindings: Env; Variables: { email: string } }>();

app.use("/api/*", requireAccess);

app.route("/api/projects", projectsRoutes);
app.route("/api/entries", entriesRoutes);
app.route("/api/fixed-costs", fixedCostsRoutes);
app.route("/api/summary", summaryRoutes);
app.route("/api/forecast", forecastRoutes);
app.route("/api/export", exportRoutes);
app.route("/api/locks", locksRoutes);

app.get("/api/me", (c) => c.json({ email: c.get("email") }));

// Fallback: serve static SPA assets for non-/api requests.
app.all("*", (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
