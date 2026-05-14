import { Hono } from "hono";
import type { Env } from "../index";
import type { MonthlyEntry } from "../../shared/types";
import { ensureYearUnlocked } from "./locks";

export const entriesRoutes = new Hono<{ Bindings: Env }>();

entriesRoutes.get("/", async (c) => {
  const year = Number(c.req.query("year"));
  if (!year) return c.json({ error: "year required" }, 400);
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM monthly_entries WHERE year = ?`,
  )
    .bind(year)
    .all<MonthlyEntry>();
  return c.json(results);
});

entriesRoutes.put("/", async (c) => {
  const body = await c.req.json<MonthlyEntry>();
  if (!body.project_id || !body.year || !body.month)
    return c.json({ error: "project_id, year, month required" }, 400);

  const lockErr = await ensureYearUnlocked(c.env.DB, body.year);
  if (lockErr) return c.json({ error: lockErr }, 423);

  await c.env.DB.prepare(
    `INSERT INTO monthly_entries (project_id, year, month, retainer_override, is_billed)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(project_id, year, month) DO UPDATE SET
       retainer_override = excluded.retainer_override,
       is_billed = excluded.is_billed`,
  )
    .bind(
      body.project_id,
      body.year,
      body.month,
      body.retainer_override ?? null,
      body.is_billed ? 1 : 0,
    )
    .run();
  return c.json({ ok: true });
});
