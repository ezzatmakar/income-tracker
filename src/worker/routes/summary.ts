import { Hono } from "hono";
import type { AppEnv } from "../index";
import type {
  Project,
  MonthlyEntry,
  FixedCost,
  FreelanceEntry,
  YearSummary,
} from "../../shared/types";
import { isYearLocked } from "./locks";

export const summaryRoutes = new Hono<AppEnv>();

summaryRoutes.get("/", async (c) => {
  const user = c.get("user");
  const year = Number(c.req.query("year"));
  if (!year) return c.json({ error: "year required" }, 400);

  const [projectsRes, entriesRes, costsRes, freelanceRes] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM projects WHERE user_id = ?`)
      .bind(user.id)
      .all<Project>(),
    c.env.DB.prepare(
      `SELECT * FROM monthly_entries WHERE user_id = ? AND year = ?`,
    )
      .bind(user.id, year)
      .all<MonthlyEntry>(),
    c.env.DB.prepare(`SELECT * FROM fixed_costs WHERE user_id = ? AND year = ?`)
      .bind(user.id, year)
      .all<FixedCost>(),
    c.env.DB.prepare(
      `SELECT month, amount FROM freelance_entries WHERE user_id = ? AND year = ?`,
    )
      .bind(user.id, year)
      .all<{ month: number; amount: number }>(),
  ]);

  const projects = projectsRes.results ?? [];
  const entries = entriesRes.results ?? [];
  const costs = costsRes.results ?? [];
  const freelance = freelanceRes.results ?? [];

  const freelanceByMonth = Array(12).fill(0);
  for (const f of freelance) freelanceByMonth[f.month - 1] += f.amount;

  const entryByKey = new Map<string, MonthlyEntry>();
  for (const e of entries) entryByKey.set(`${e.project_id}|${e.month}`, e);

  const costByMonth = new Map<number, FixedCost>();
  for (const fc of costs) costByMonth.set(fc.month, fc);

  const perProject: YearSummary["per_project"] = [];
  const monthIncentive = Array(12).fill(0);

  for (const p of projects) {
    if (p.status === "Pending") continue;
    const startY = Number(p.start_date.slice(0, 4));
    const startM = Number(p.start_date.slice(5, 7));
    const endY = p.end_date ? Number(p.end_date.slice(0, 4)) : null;
    const endM = p.end_date ? Number(p.end_date.slice(5, 7)) : null;

    const months: number[] = [];
    let projectTotal = 0;
    for (let m = 1; m <= 12; m++) {
      const beforeStart = year < startY || (year === startY && m < startM);
      const afterEnd =
        endY !== null && (year > endY || (year === endY && endM !== null && m > endM));
      if (beforeStart || afterEnd) {
        months.push(0);
        continue;
      }
      const entry = entryByKey.get(`${p.id}|${m}`);
      const retainer = entry?.retainer_override ?? p.retainer_amount;
      const incentive = retainer * p.incentive_percentage;
      months.push(incentive);
      projectTotal += incentive;
      monthIncentive[m - 1] += incentive;
    }
    perProject.push({
      project_id: p.id,
      name: p.name,
      project_type: p.project_type,
      status: p.status,
      months,
      total: projectTotal,
    });
  }

  const months = Array.from({ length: 12 }, (_, i) => {
    const fc = costByMonth.get(i + 1);
    const basic = fc?.basic_salary ?? 40000;
    const bounce = fc?.sales_bounce ?? 0;
    const incentive = monthIncentive[i];
    const freelanceAmt = freelanceByMonth[i];
    return {
      month: i + 1,
      total_incentive: incentive,
      freelance: freelanceAmt,
      basic_salary: basic,
      sales_bounce: bounce,
      grand_total: incentive + freelanceAmt + basic + bounce,
    };
  });

  const totals = months.reduce(
    (acc, m) => ({
      incentive: acc.incentive + m.total_incentive,
      freelance: acc.freelance + m.freelance,
      basic_salary: acc.basic_salary + m.basic_salary,
      sales_bounce: acc.sales_bounce + m.sales_bounce,
      grand_total: acc.grand_total + m.grand_total,
    }),
    { incentive: 0, freelance: 0, basic_salary: 0, sales_bounce: 0, grand_total: 0 },
  );

  const summary: YearSummary = {
    year,
    locked: await isYearLocked(c.env.DB, user.id, year),
    months,
    totals,
    per_project: perProject.sort((a, b) => b.total - a.total),
  };
  return c.json(summary);
});
