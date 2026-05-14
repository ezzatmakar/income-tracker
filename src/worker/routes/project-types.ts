import { Hono } from "hono";
import type { AppEnv } from "../index";
import type { ProjectTypeDef } from "../../shared/types";

export const projectTypesRoutes = new Hono<AppEnv>();

projectTypesRoutes.get("/", async (c) => {
  const user = c.get("user");
  const { results } = await c.env.DB.prepare(
    `SELECT id, name, default_percentage, sort_order
       FROM project_types
      WHERE user_id = ?
      ORDER BY sort_order, name`,
  )
    .bind(user.id)
    .all<ProjectTypeDef>();
  return c.json(results);
});

projectTypesRoutes.post("/", async (c) => {
  const user = c.get("user");
  const body = await c.req.json<Partial<ProjectTypeDef>>();
  if (!body.name?.trim()) return c.json({ error: "name required" }, 400);
  if (
    body.default_percentage == null ||
    body.default_percentage < 0 ||
    body.default_percentage > 1
  )
    return c.json({ error: "default_percentage must be 0-1" }, 400);

  const id = crypto.randomUUID();
  const sort = body.sort_order ?? Date.now();
  try {
    await c.env.DB.prepare(
      `INSERT INTO project_types (id, user_id, name, default_percentage, sort_order)
       VALUES (?, ?, ?, ?, ?)`,
    )
      .bind(id, user.id, body.name.trim(), body.default_percentage, sort)
      .run();
  } catch (e) {
    if (String(e).includes("UNIQUE")) {
      return c.json({ error: "type with that name already exists" }, 409);
    }
    throw e;
  }

  const row = await c.env.DB.prepare(
    `SELECT id, name, default_percentage, sort_order FROM project_types WHERE id = ?`,
  )
    .bind(id)
    .first<ProjectTypeDef>();
  return c.json(row, 201);
});

projectTypesRoutes.patch("/:id", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");
  const body = await c.req.json<Partial<ProjectTypeDef>>();

  const fields: string[] = [];
  const values: unknown[] = [];
  if (body.name !== undefined) {
    if (!body.name.trim()) return c.json({ error: "name required" }, 400);
    fields.push("name = ?");
    values.push(body.name.trim());
  }
  if (body.default_percentage !== undefined) {
    if (body.default_percentage < 0 || body.default_percentage > 1)
      return c.json({ error: "default_percentage must be 0-1" }, 400);
    fields.push("default_percentage = ?");
    values.push(body.default_percentage);
  }
  if (body.sort_order !== undefined) {
    fields.push("sort_order = ?");
    values.push(body.sort_order);
  }
  if (fields.length === 0) return c.json({ error: "no fields" }, 400);
  values.push(id, user.id);

  try {
    await c.env.DB.prepare(
      `UPDATE project_types SET ${fields.join(", ")} WHERE id = ? AND user_id = ?`,
    )
      .bind(...values)
      .run();
  } catch (e) {
    if (String(e).includes("UNIQUE")) {
      return c.json({ error: "type with that name already exists" }, 409);
    }
    throw e;
  }

  const row = await c.env.DB.prepare(
    `SELECT id, name, default_percentage, sort_order
       FROM project_types WHERE id = ? AND user_id = ?`,
  )
    .bind(id, user.id)
    .first<ProjectTypeDef>();
  if (!row) return c.json({ error: "not found" }, 404);
  return c.json(row);
});

projectTypesRoutes.delete("/:id", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");

  // Don't delete a type that's still in use by projects.
  const inUse = await c.env.DB.prepare(
    `SELECT COUNT(*) AS n FROM projects
      WHERE user_id = ?
        AND project_type = (SELECT name FROM project_types WHERE id = ? AND user_id = ?)`,
  )
    .bind(user.id, id, user.id)
    .first<{ n: number }>();
  if (inUse && inUse.n > 0) {
    return c.json({ error: `still used by ${inUse.n} project(s)` }, 409);
  }

  await c.env.DB.prepare(
    `DELETE FROM project_types WHERE id = ? AND user_id = ?`,
  )
    .bind(id, user.id)
    .run();
  return c.json({ ok: true });
});
