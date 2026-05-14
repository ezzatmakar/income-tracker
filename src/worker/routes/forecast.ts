import { Hono } from "hono";
import type { Env } from "../index";
import type { Project, ForecastRow } from "../../shared/types";

export const forecastRoutes = new Hono<{ Bindings: Env }>();

/**
 * For each Active (and optionally Pending) project, compute annualized income
 * for the requested year:
 *   active_months = months within [start_date, end_date] that fall in `year`
 *   income        = retainer * percentage * active_months
 */
forecastRoutes.get("/", async (c) => {
  const year = Number(c.req.query("year") ?? new Date().getUTCFullYear());
  const includePending = c.req.query("include_pending") === "1";

  const { results } = await c.env.DB.prepare(`SELECT * FROM projects`).all<Project>();
  const projects = results ?? [];

  const rows: ForecastRow[] = [];
  for (const p of projects) {
    if (p.status === "Churned" || p.status === "Paused") continue;
    if (p.status === "Pending" && !includePending) continue;

    const startY = Number(p.start_date.slice(0, 4));
    const startM = Number(p.start_date.slice(5, 7));
    const endY = p.end_date ? Number(p.end_date.slice(0, 4)) : null;
    const endM = p.end_date ? Number(p.end_date.slice(5, 7)) : null;

    let active = 0;
    for (let m = 1; m <= 12; m++) {
      const beforeStart = year < startY || (year === startY && m < startM);
      const afterEnd =
        endY !== null && (year > endY || (year === endY && endM !== null && m > endM));
      if (!beforeStart && !afterEnd) active++;
    }
    rows.push({
      project_id: p.id,
      name: p.name,
      project_type: p.project_type,
      status: p.status,
      retainer: p.retainer_amount,
      percentage: p.incentive_percentage,
      active_months: active,
      income: p.retainer_amount * p.incentive_percentage * active,
    });
  }

  const grand_total = rows.reduce((s, r) => s + r.income, 0);
  return c.json({ year, rows, grand_total });
});
