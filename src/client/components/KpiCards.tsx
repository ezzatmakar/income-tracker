import { fmtGBP } from "../lib/format";
import type { YearSummary } from "../../shared/types";

export function KpiCards({
  summary,
  prevSummary,
}: {
  summary: YearSummary;
  prevSummary?: YearSummary;
}) {
  const cards = [
    { label: "Total Annual Incentive", value: summary.totals.incentive, prev: prevSummary?.totals.incentive },
    { label: "Basic Salary (annual)", value: summary.totals.basic_salary, prev: prevSummary?.totals.basic_salary },
    { label: "Sales Bounce (annual)", value: summary.totals.sales_bounce, prev: prevSummary?.totals.sales_bounce },
    { label: `Grand Total ${summary.year}`, value: summary.totals.grand_total, prev: prevSummary?.totals.grand_total },
  ];
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((c) => {
        const delta = c.prev != null ? c.value - c.prev : null;
        const pct = c.prev ? (delta! / c.prev) * 100 : null;
        return (
          <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="text-xs uppercase tracking-wide text-slate-500">{c.label}</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums">{fmtGBP(c.value)}</div>
            {delta != null && pct != null && (
              <div
                className={
                  "mt-1 text-xs " +
                  (delta > 0 ? "text-emerald-600" : delta < 0 ? "text-rose-600" : "text-slate-500")
                }
              >
                {delta >= 0 ? "▲" : "▼"} {fmtGBP(Math.abs(delta))} ({pct.toFixed(1)}%) vs prev year
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
