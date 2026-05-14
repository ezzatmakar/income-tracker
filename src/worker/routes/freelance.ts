import { Hono } from "hono";
import type { AppEnv } from "../index";
import type { FreelanceEntry } from "../../shared/types";
import { ensureYearUnlocked } from "./locks";

export const freelanceRoutes = new Hono<AppEnv>();

freelanceRoutes.get("/", async (c) => {
  const user = c.get("user");
  const year = Number(c.req.query("year"));
  if (!year) return c.json({ error: "year required" }, 400);
  const { results } = await c.env.DB.prepare(
    `SELECT id, year, month, description, amount, is_paid, occurred_on, created_at
       FROM freelance_entries
      WHERE user_id = ? AND year = ?
      ORDER BY month, occurred_on, created_at`,
  )
    .bind(user.id, year)
    .all<FreelanceEntry>();
  return c.json(results);
});

freelanceRoutes.post("/", async (c) => {
  const user = c.get("user");
  const body = await c.req.json<Partial<FreelanceEntry>>();
  const err = validate(body, true);
  if (err) return c.json({ error: err }, 400);

  const lockErr = await ensureYearUnlocked(c.env.DB, user.id, body.year!);
  if (lockErr) return c.json({ error: lockErr }, 423);

  const id = crypto.randomUUID();
  await c.env.DB.prepare(
    `INSERT INTO freelance_entries
       (id, user_id, year, month, description, amount, is_paid, occurred_on)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      user.id,
      body.year!,
      body.month!,
      body.description!.trim(),
      body.amount!,
      body.is_paid ? 1 : 0,
      body.occurred_on ?? null,
    )
    .run();

  const row = await c.env.DB.prepare(
    `SELECT id, year, month, description, amount, is_paid, occurred_on, created_at
       FROM freelance_entries WHERE id = ?`,
  )
    .bind(id)
    .first<FreelanceEntry>();
  return c.json(row, 201);
});

freelanceRoutes.patch("/:id", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");
  const body = await c.req.json<Partial<FreelanceEntry>>();
  const err = validate(body, false);
  if (err) return c.json({ error: err }, 400);

  const fields: string[] = [];
  const values: unknown[] = [];
  const allowed = ["year", "month", "description", "amount", "is_paid", "occurred_on"] as const;
  for (const k of allowed) {
    if (k in body) {
      fields.push(`${k} = ?`);
      const v = (body as Record<string, unknown>)[k];
      values.push(k === "is_paid" ? (v ? 1 : 0) : v ?? null);
    }
  }
  if (fields.length === 0) return c.json({ error: "no fields" }, 400);
  values.push(id, user.id);

  await c.env.DB.prepare(
    `UPDATE freelance_entries SET ${fields.join(", ")} WHERE id = ? AND user_id = ?`,
  )
    .bind(...values)
    .run();

  const row = await c.env.DB.prepare(
    `SELECT id, year, month, description, amount, is_paid, occurred_on, created_at
       FROM freelance_entries WHERE id = ? AND user_id = ?`,
  )
    .bind(id, user.id)
    .first<FreelanceEntry>();
  if (!row) return c.json({ error: "not found" }, 404);
  return c.json(row);
});

freelanceRoutes.delete("/:id", async (c) => {
  const user = c.get("user");
  const id = c.req.param("id");
  await c.env.DB.prepare(
    `DELETE FROM freelance_entries WHERE id = ? AND user_id = ?`,
  )
    .bind(id, user.id)
    .run();
  return c.json({ ok: true });
});

function validate(body: Partial<FreelanceEntry>, create: boolean): string | null {
  if (create) {
    if (!body.year) return "year required";
    if (!body.month) return "month required";
    if (!body.description?.trim()) return "description required";
    if (body.amount == null) return "amount required";
  }
  if (body.month != null && (body.month < 1 || body.month > 12)) return "month must be 1-12";
  if (body.amount != null && body.amount < 0) return "amount must be >= 0";
  return null;
}
