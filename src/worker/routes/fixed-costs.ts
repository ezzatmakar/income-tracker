import { Hono } from "hono";
import type { Env } from "../index";
import type { FixedCost } from "../../shared/types";
import { ensureYearUnlocked } from "./locks";

export const fixedCostsRoutes = new Hono<{ Bindings: Env }>();

fixedCostsRoutes.get("/", async (c) => {
  const year = Number(c.req.query("year"));
  if (!year) return c.json({ error: "year required" }, 400);
  const { results } = await c.env.DB.prepare(
    `SELECT * FROM fixed_costs WHERE year = ? ORDER BY month`,
  )
    .bind(year)
    .all<FixedCost>();
  return c.json(results);
});

fixedCostsRoutes.put("/", async (c) => {
  const body = await c.req.json<FixedCost>();
  if (!body.year || !body.month)
    return c.json({ error: "year, month required" }, 400);

  const lockErr = await ensureYearUnlocked(c.env.DB, body.year);
  if (lockErr) return c.json({ error: lockErr }, 423);

  await c.env.DB.prepare(
    `INSERT INTO fixed_costs (year, month, basic_salary, sales_bounce)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(year, month) DO UPDATE SET
       basic_salary = excluded.basic_salary,
       sales_bounce = excluded.sales_bounce`,
  )
    .bind(body.year, body.month, body.basic_salary ?? 40000, body.sales_bounce ?? 0)
    .run();
  return c.json({ ok: true });
});
