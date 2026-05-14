import { Hono } from "hono";
import type { AppEnv } from "../index";
import type { Project, MonthlyEntry, FixedCost } from "../../shared/types";

export const exportRoutes = new Hono<AppEnv>();

const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

exportRoutes.get("/", async (c) => {
  const user = c.get("user");
  const year = Number(c.req.query("year"));
  if (!year) return c.json({ error: "year required" }, 400);

  const [projectsRes, entriesRes, costsRes, freelanceRes] = await Promise.all([
    c.env.DB.prepare(`SELECT * FROM projects WHERE user_id = ?`).bind(user.id).all<Project>(),
    c.env.DB.prepare(`SELECT * FROM monthly_entries WHERE user_id = ? AND year = ?`).bind(user.id, year).all<MonthlyEntry>(),
    c.env.DB.prepare(`SELECT * FROM fixed_costs WHERE user_id = ? AND year = ?`).bind(user.id, year).all<FixedCost>(),
    c.env.DB.prepare(`SELECT month, amount FROM freelance_entries WHERE user_id = ? AND year = ?`).bind(user.id, year).all<{ month: number; amount: number }>(),
  ]);

  const projects = (projectsRes.results ?? []).filter((p) => p.status !== "Pending");
  const entries = entriesRes.results ?? [];
  const costs = costsRes.results ?? [];
  const freelance = freelanceRes.results ?? [];

  const freelanceByMonth = Array(12).fill(0);
  for (const f of freelance) freelanceByMonth[f.month - 1] += f.amount;

  const entryByKey = new Map<string, MonthlyEntry>();
  for (const e of entries) entryByKey.set(`${e.project_id}|${e.month}`, e);

  const costByMonth = new Map<number, FixedCost>();
  for (const fc of costs) costByMonth.set(fc.month, fc);

  const header = ["Project","Type","%","Retainer", ...MONTHS, "Total"];
  const rows: string[][] = [header];
  const monthTotals = Array(12).fill(0);

  for (const p of projects) {
    const startY = Number(p.start_date.slice(0, 4));
    const startM = Number(p.start_date.slice(5, 7));
    const endY = p.end_date ? Number(p.end_date.slice(0, 4)) : null;
    const endM = p.end_date ? Number(p.end_date.slice(5, 7)) : null;

    const cells: number[] = [];
    let projectTotal = 0;
    for (let m = 1; m <= 12; m++) {
      const beforeStart = year < startY || (year === startY && m < startM);
      const afterEnd =
        endY !== null && (year > endY || (year === endY && endM !== null && m > endM));
      if (beforeStart || afterEnd) {
        cells.push(0);
        continue;
      }
      const entry = entryByKey.get(`${p.id}|${m}`);
      const retainer = entry?.retainer_override ?? p.retainer_amount;
      const v = retainer * p.incentive_percentage;
      cells.push(v);
      projectTotal += v;
      monthTotals[m - 1] += v;
    }
    rows.push([
      p.name,
      p.project_type,
      `${(p.incentive_percentage * 100).toFixed(0)}%`,
      String(p.retainer_amount),
      ...cells.map((v) => v.toFixed(2)),
      projectTotal.toFixed(2),
    ]);
  }

  const totalIncentive = monthTotals.reduce((a, b) => a + b, 0);
  rows.push(["Total Incentive","","",""].concat(monthTotals.map((v) => v.toFixed(2))).concat([totalIncentive.toFixed(2)]));

  const salaries = Array.from({ length: 12 }, (_, i) => costByMonth.get(i + 1)?.basic_salary ?? 40000);
  const bounces = Array.from({ length: 12 }, (_, i) => costByMonth.get(i + 1)?.sales_bounce ?? 0);
  rows.push(["Freelance","","",""].concat(freelanceByMonth.map((v) => v.toFixed(2))).concat([freelanceByMonth.reduce((a,b)=>a+b,0).toFixed(2)]));
  rows.push(["Basic Salary","","",""].concat(salaries.map((v) => v.toFixed(2))).concat([salaries.reduce((a,b)=>a+b,0).toFixed(2)]));
  rows.push(["Sales Bounce","","",""].concat(bounces.map((v) => v.toFixed(2))).concat([bounces.reduce((a,b)=>a+b,0).toFixed(2)]));
  const grand = monthTotals.map((v, i) => v + freelanceByMonth[i] + salaries[i] + bounces[i]);
  rows.push(["Grand Total","","",""].concat(grand.map((v) => v.toFixed(2))).concat([grand.reduce((a,b)=>a+b,0).toFixed(2)]));

  const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="incentive-${year}.csv"`,
    },
  });
});

function csvEscape(v: string): string {
  if (/[,"\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}
