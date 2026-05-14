import { Hono } from "hono";
import type { AppEnv } from "../index";
import type { MonthlyEntry } from "../../shared/types";
import { ensureYearUnlocked } from "./locks";

export const entriesRoutes = new Hono<AppEnv>();

entriesRoutes.get("/", async (c) => {
  const user = c.get("user");
  const year = Number(c.req.query("year"));
  if (!year) return c.json({ error: "year required" }, 400);
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM monthly_entries WHERE user_id = ? AND year = ?`,
  )
    .bind(user.id, year)
    .all<MonthlyEntry>();
  return c.json(results);
});

entriesRoutes.put("/", async (c) => {
  const user = c.get("user");
  const body = await c.req.json<MonthlyEntry>();
  if (!body.project_id || !body.year || !body.month)
    return c.json({ error: "project_id, year, month required" }, 400);

  const lockErr = await ensureYearUnlocked(c.env.DB, user.id, body.year);
  if (lockErr) return c.json({ error: lockErr }, 423);

  // Confirm the project belongs to this user.
  const owns = await c.env.DB.prepare(
    `SELECT 1 FROM projects WHERE id = ? AND user_id = ?`,
  )
    .bind(body.project_id, user.id)
    .first();
  if (!owns) return c.json({ error: "not found" }, 404);

  await c.env.DB.prepare(
    `INSERT INTO monthly_entries
       (user_id, project_id, year, month, retainer_override, is_billed)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(project_id, year, month) DO UPDATE SET
       retainer_override = excluded.retainer_override,
       is_billed = excluded.is_billed`,
  )
    .bind(
      user.id,
      body.project_id,
      body.year,
      body.month,
      body.retainer_override ?? null,
      body.is_billed ? 1 : 0,
    )
    .run();
  return c.json({ ok: true });
});
