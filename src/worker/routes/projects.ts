import { Hono } from "hono";
import type { AppEnv } from "../index";
import {
  STATUSES,
  type Project,
  type Status,
} from "../../shared/types";

export const projectsRoutes = new Hono<AppEnv>();

projectsRoutes.get("/", async (c) => {
  const user = c.get("user");
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM projects WHERE user_id = ? ORDER BY status = 'Churned', name`,
  )
    .bind(user.id)
    .all<Project>();
  return c.json(results);
});

projectsRoutes.post("/", async (c) => {
  const user = c.get("user");
  const body = await c.req.json<Partial<Project>>();
  const err = validate(body, true);
  if (err) return c.json({ error: err }, 400);

  // If no percentage given, look up the user's default for this type.
  let percentage = body.incentive_percentage;
  if (percentage == null) {
    const def = await c.env.DB.prepare(
      `SELECT default_percentage FROM project_types WHERE user_id = ? AND name = ?`,
    )
      .bind(user.id, body.project_type!)
      .first<{ default_percentage: number }>();
    percentage = def?.default_percentage ?? 0;
  }

  const id = crypto.randomUUID();

  await c.env.DB.prepare(
    `INSERT INTO projects
      (id, user_id, name, project_type, incentive_percentage, retainer_amount,
       currency, start_date, end_date, status, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      user.id,
      body.name!.trim(),
      body.project_type!,
      percentage,
      body.retainer_amount!,
      body.currency ?? "GBP",
      body.start_date!,
      body.end_date ?? null,
      body.status!,
      body.notes ?? null,
    )
    .run();

  const project = await c.env.DB.prepare(
    `SELECT * FROM projects WHERE id = ? AND user_id = ?`,
  )
    .bind(id, user.id)
    .first<Project>();
  return c.json(project, 201);
});

projectsRoutes.patch("/:id", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");
  const body = await c.req.json<Partial<Project>>();
  const err = validate(body, false);
  if (err) return c.json({ error: err }, 400);

  const fields: string[] = [];
  const values: unknown[] = [];
  const allowed: (keyof Project)[] = [
    "name",
    "project_type",
    "incentive_percentage",
    "retainer_amount",
    "currency",
    "start_date",
    "end_date",
    "status",
    "notes",
  ];
  for (const k of allowed) {
    if (k in body) {
      fields.push(`${k} = ?`);
      values.push((body as Record<string, unknown>)[k] ?? null);
    }
  }
  if (fields.length === 0) return c.json({ error: "no fields" }, 400);
  fields.push(`updated_at = datetime('now')`);
  values.push(id, user.id);

  await c.env.DB.prepare(
    `UPDATE projects SET ${fields.join(", ")} WHERE id = ? AND user_id = ?`,
  )
    .bind(...values)
    .run();

  const project = await c.env.DB.prepare(
    `SELECT * FROM projects WHERE id = ? AND user_id = ?`,
  )
    .bind(id, user.id)
    .first<Project>();
  if (!project) return c.json({ error: "not found" }, 404);
  return c.json(project);
});

projectsRoutes.delete("/:id", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");
  await c.env.DB.prepare(`DELETE FROM projects WHERE id = ? AND user_id = ?`)
    .bind(id, user.id)
    .run();
  return c.json({ ok: true });
});

function validate(body: Partial<Project>, create: boolean): string | null {
  if (create) {
    if (!body.name?.trim()) return "name required";
    if (!body.project_type) return "project_type required";
    if (body.retainer_amount == null) return "retainer_amount required";
    if (!body.start_date) return "start_date required";
    if (!body.status) return "status required";
  }
  if (body.status && !STATUSES.includes(body.status as Status))
    return "invalid status";
  if (
    body.incentive_percentage != null &&
    (body.incentive_percentage < 0 || body.incentive_percentage > 1)
  )
    return "incentive_percentage must be 0-1";
  return null;
}
